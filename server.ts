/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express, { Request, Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { proprietaryTransactions } from './src/data/transactions.js';
import { FinancialFilters, PropertyType, DealStatus } from './src/types.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialization helper for Gemini SDK to prevent crashes on startup if key is missing
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is required to generate outreach emails. Please set it in Settings > Secrets.');
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// -------------------------------------------------------------
// API ROUTES
// -------------------------------------------------------------

// 1. Get all proprietary transactions with option to reset or filter on backend
app.get('/api/transactions', (req: Request, res: Response) => {
  try {
    res.json({ success: true, data: proprietaryTransactions });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 1b. Live ACRIS Public Records Proxy Route
app.get('/api/acris', async (req: Request, res: Response) => {
  try {
    const { streetNumber, streetName } = req.query;
    if (!streetNumber || !streetName) {
      return res.status(400).json({ success: false, error: 'streetNumber and streetName parameters are required.' });
    }

    const num = String(streetNumber).trim();
    // Normalize street name for ACRIS matching (uppercase, trimmed)
    const name = String(streetName).trim().toUpperCase();

    // 1. Query Legals dataset (ygne-9wy3) to find matching document IDs
    const legalsUrl = `https://data.cityofnewyork.us/resource/ygne-9wy3.json?street_number=${encodeURIComponent(num)}&$where=street_name LIKE '%25${encodeURIComponent(name)}%25'&$limit=50`;
    
    console.log(`[ACRIS] Fetching legals from: ${legalsUrl}`);
    const legalsRes = await fetch(legalsUrl);
    if (!legalsRes.ok) {
      throw new Error(`ACRIS Legals SODA API responded with status ${legalsRes.status}`);
    }
    const legalsData = (await legalsRes.json()) as any[];

    if (!legalsData || legalsData.length === 0) {
      return res.json({ success: true, data: [], source: 'NYC ACRIS API (No records found)' });
    }

    // Extract unique document_ids
    const docIds = Array.from(new Set(legalsData.map(row => row.document_id).filter(Boolean))) as string[];
    if (docIds.length === 0) {
      return res.json({ success: true, data: [], source: 'NYC ACRIS API (No document IDs)' });
    }

    // limit to most recent 15 transactions to ensure fast response and stay within safe SODA query sizes
    const slicedDocIds = docIds.slice(0, 15);
    const docIdsQuery = slicedDocIds.map(id => `'${id}'`).join(',');

    // 2. Query Real Property Master dataset (bnby-7z6b) to get transaction details (doc_type, recorded_date, document_amount)
    const masterUrl = `https://data.cityofnewyork.us/resource/bnby-7z6b.json?$where=document_id in (${encodeURIComponent(docIdsQuery)})`;
    console.log(`[ACRIS] Fetching master records: ${masterUrl}`);
    const masterRes = await fetch(masterUrl);
    if (!masterRes.ok) {
      throw new Error(`ACRIS Master SODA API responded with status ${masterRes.status}`);
    }
    const masterData = (await masterRes.json()) as any[];

    // 3. Query Real Property Parties dataset (t7me-v2nd) to fetch Buyer/Seller (Grantor/Grantee) identities
    const partiesUrl = `https://data.cityofnewyork.us/resource/t7me-v2nd.json?$where=document_id in (${encodeURIComponent(docIdsQuery)})&$limit=100`;
    console.log(`[ACRIS] Fetching transaction parties: ${partiesUrl}`);
    const partiesRes = await fetch(partiesUrl);
    let partiesData: any[] = [];
    if (partiesRes.ok) {
      partiesData = (await partiesRes.json()) as any[];
    }

    // Map document_id -> structured parties
    const partiesMap: Record<string, { grantors: string[]; grantees: string[] }> = {};
    partiesData.forEach(p => {
      const docId = p.document_id;
      if (!partiesMap[docId]) {
        partiesMap[docId] = { grantors: [], grantees: [] };
      }
      const partyName = p.name ? String(p.name).trim() : 'UNKNOWN';
      // Party type "1" is the Grantor/Seller/Debtor; Party type "2" is the Grantee/Buyer/Creditor
      if (p.party_type === '1') {
        partiesMap[docId].grantors.push(partyName);
      } else if (p.party_type === '2') {
        partiesMap[docId].grantees.push(partyName);
      }
    });

    // Combine Master info, Legals, and Parties
    const combined = masterData.map(m => {
      const docId = m.document_id;
      const parties = partiesMap[docId] || { grantors: [], grantees: [] };
      const legal = legalsData.find(l => l.document_id === docId) || {};

      return {
        documentId: docId,
        docType: m.doc_type || 'UNKNOWN',
        documentDate: m.document_date ? m.document_date.split('T')[0] : null,
        recordedDate: m.recorded_filed ? m.recorded_filed.split('T')[0] : null,
        amount: m.document_amount ? parseFloat(m.document_amount) : 0,
        percentTransferred: m.percent_transferred ? parseFloat(m.percent_transferred) : null,
        borough: legal.borough || null,
        block: legal.block || null,
        lot: legal.lot || null,
        streetNumber: legal.street_number || '',
        streetName: legal.street_name || '',
        grantors: parties.grantors,
        grantees: parties.grantees
      };
    });

    // Sort by transaction date descending
    combined.sort((a, b) => {
      const dateA = a.documentDate ? new Date(a.documentDate).getTime() : 0;
      const dateB = b.documentDate ? new Date(b.documentDate).getTime() : 0;
      return dateB - dateA;
    });

    res.json({ success: true, data: combined, source: 'NYC ACRIS Live API' });
  } catch (error: any) {
    console.error('[ACRIS] Error processing live public record check:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// 2. Comps engine - Surface and rank comparable assets
app.post('/api/comps', (req: Request, res: Response) => {
  try {
    const { targetId, sizeTolerance = 0.35, capRateTolerance = 0.015 } = req.body;
    
    if (!targetId) {
      return res.status(400).json({ success: false, error: 'targetId is required' });
    }

    const target = proprietaryTransactions.find((tx) => tx.id === targetId);
    if (!target) {
      return res.status(404).json({ success: false, error: 'Target asset not found' });
    }

    // Filter database for potential comparable assets
    const potentialComps = proprietaryTransactions.filter((tx) => {
      // Must not be the target asset itself
      if (tx.id === target.id) return false;

      // Rule 1: Prefer exact property type, but let Mixed-Use / Office / Retail cross-match with high penalty
      const isSameType = tx.propertyType === target.propertyType;
      
      // Calculate differences for rating
      const sizeDiff = Math.abs(tx.squareFeet - target.squareFeet) / target.squareFeet;
      const valueDiff = Math.abs(tx.propertyValue - target.propertyValue) / target.propertyValue;
      const capDiff = Math.abs(tx.capRate - target.capRate);

      // Filter limits (dynamic but default tolerance values)
      const sizeMatch = sizeDiff <= sizeTolerance;
      const capMatch = capDiff <= capRateTolerance;

      // A good comp is either:
      // - Same property type, within size bounds
      // - Or closely related class, within tight size and value bounds
      return (isSameType && sizeMatch) || (sizeDiff <= 0.5 && valueDiff <= 0.5);
    });

    // Score and rank comparable transactions
    const scoredComps = potentialComps.map((tx) => {
      let score = 100;

      // Penalty for different property type
      if (tx.propertyType !== target.propertyType) {
        score -= 30;
      }

      // Penalty for submarket difference (prefer identical submarket)
      if (tx.submarket !== target.submarket) {
        score -= 15;
      }

      // Size similarity penalty (max -20)
      const sizeDiff = Math.abs(tx.squareFeet - target.squareFeet) / target.squareFeet;
      score -= Math.min(20, sizeDiff * 40);

      // Cap rate similarity penalty (max -15)
      const capDiff = Math.abs(tx.capRate - target.capRate);
      score -= Math.min(15, capDiff * 500);

      // Age of transaction penalty (Active Marketing is great, older closed deals slightly less relevant)
      if (tx.dealStatus === 'Closed') {
        const dateYear = parseInt(tx.transactionDate.split('-')[0] || '2026', 10);
        if (dateYear < 2026) {
          score -= 5;
        }
      } else {
        // Active deals are highly relevant as direct marketing competition
        score += 5;
      }

      return {
        transaction: tx,
        similarityScore: Math.max(0, Math.round(score)),
        metrics: {
          sizeDiffPercent: Math.round((tx.squareFeet - target.squareFeet) / target.squareFeet * 100),
          valueDiffPercent: Math.round((tx.propertyValue - target.propertyValue) / target.propertyValue * 100),
          capDiffPercent: (tx.capRate - target.capRate) * 100
        }
      };
    });

    // Sort by similarity score descending
    scoredComps.sort((a, b) => b.similarityScore - a.similarityScore);

    res.json({
      success: true,
      target,
      comps: scoredComps
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 3. AI Outreach Generation - Generate personalized outreach using Gemini
app.post('/api/outreach', async (req: Request, res: Response) => {
  try {
    const { targetId, selectedCompIds, tone = 'professional' } = req.body;

    if (!targetId) {
      return res.status(400).json({ success: false, error: 'targetId is required' });
    }

    const target = proprietaryTransactions.find((tx) => tx.id === targetId);
    if (!target) {
      return res.status(404).json({ success: false, error: 'Target property not found' });
    }

    const comps = proprietaryTransactions.filter((tx) => selectedCompIds?.includes(tx.id));

    // Gather submarket specific context to feed to Gemini
    let localMarketSummary = '';
    if (target.submarket === 'Midtown East') {
      localMarketSummary = 'Midtown East is showing a powerful "flight-to-quality" trend. Class-A offices with modern amenities and high transit scores are commanding premium valuations. Cap rates have stabilized around 5.0%-5.8% as private capital and family offices compete for trophy corner positions.';
    } else if (target.submarket === 'Financial District') {
      localMarketSummary = 'The Financial District is undergoing massive structural adaptation, with office-to-residential conversions driving significant capital migration. Pure office yields are expanding slightly, while premier multi-family properties and boutique transit-oriented retail maintain high demand. Cap rates hover around 4.2%-6.0% depending on tenancy credit.';
    } else if (target.submarket === 'Flatiron & Chelsea') {
      localMarketSummary = 'Chelsea and the Flatiron District remain premier tech and creative hubs. High-ceilinged loft spaces, gallery warehouses, and mixed-use transit nodes command top-tier pricing. Private equity is actively hunting for value-add recapitalization opportunities here. Multi-family cap rates are ultra-tight at 4.0%-4.8%.';
    } else if (target.submarket === 'Williamsburg & DUMBO') {
      localMarketSummary = 'Williamsburg & DUMBO represent Brooklyns highest-velocity institutional submarket. Water frontage, boutique hospitality, and luxury multi-family walkups exhibit high pricing leverage. Institutional core funds are aggressively looking to deploy capital, keeping cap rates for core residential near 4.1%-4.5%.';
    } else {
      localMarketSummary = 'Long Island City continues to see massive industrial transformation and residential densification. In-fill last-mile logistics assets are extremely hot, with cap rates hovering around 6.0%-6.6% due to scarce industrial zoning. Multi-family towers maintain stable yields with strong transit connection to Manhattan.';
    }

    // Lazy load the Gemini SDK client
    const ai = getGeminiClient();

    // Construct detailed prompt
    const prompt = `
You are an institutional commercial real estate investment broker specializing in the New York City market.
Your task is to draft a highly personalized, targeted outreach email to ${target.owner}, the landlord of "${target.address}" in ${target.submarket}, ${target.city}, ${target.state}.

The goal of the email is to pitch a brief strategic valuation call, suggesting that current market developments and specific recent transactions in their immediate submarket create a compelling window for a sale, joint-venture, or recapitalization.

Here is the TARGET ASSET we are reaching out about:
- Address: ${target.address}
- Submarket: ${target.submarket}
- Property Type: ${target.propertyType}
- Size: ${target.squareFeet.toLocaleString()} sq ft
- Current Value estimate: $${(target.propertyValue / 1000000).toFixed(1)}M
- implied Cap Rate: ${(target.capRate * 100).toFixed(2)}%
- Description: ${target.description}
- Current Owner: ${target.owner}

Here are the RECENT COMPARABLE TRANSACTIONS (Comps) from our database to reference in the email to build credibility:
${comps.map((comp, idx) => `
Comp #${idx + 1}:
- Address: ${comp.address}
- Property Type: ${comp.propertyType}
- Value: $${(comp.propertyValue / 1000000).toFixed(1)}M
- Cap Rate: ${(comp.capRate * 100).toFixed(2)}%
- Deal Status: ${comp.dealStatus} (${comp.dealStatus === 'Closed' ? `Closed on ${comp.transactionDate}` : 'Currently Actively Marketing'})
- Square Feet: ${comp.squareFeet.toLocaleString()} sq ft
- Description: ${comp.description}
- Key Players: Buyer: ${comp.buyer}, Seller: ${comp.seller}
`).join('\n')}

CURRENT LOCAL MARKET CONDITIONS (Submarket Context):
${localMarketSummary}

OUTREACH SPECIFICATIONS:
- Desired Tone: ${tone} (make it sound highly authentic, tailored, avoiding generic robotic marketing buzzwords)
- Sender Name: Jordan Mason, Senior Director
- Sender Team: Capital Markets Advisory Group
- The email must SEAMLESSLY weave:
  1. An organic, professional opener addressing ${target.owner} regarding their holding at ${target.address}.
  2. Direct, sophisticated references to the comparable transactions listed above (especially highlighting values, cap rates, or buyers to demonstrate deep market tracking).
  3. A brief, compelling distillation of current local submarket conditions.
  4. A strategic, logical rationale tailored to their specific property type (${target.propertyType}) explaining why right now is an optimal window for them to explore a sale or recapitalization (e.g. cap rate trends, capital recycling, flight to quality, or scarcity premiums).
  5. A crisp, low-pressure Call to Action (CTA) proposing a brief 10-minute call next week to discuss our recent valuation analysis, local transaction velocity, or gauge their appetite.

Return a JSON object matching the requested schema. Ensure the email subject is highly professional and high-impact.
`;

    const modelsToTry = ['gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest'];
    let responseText = '';
    let lastError: any = null;

    for (const modelName of modelsToTry) {
      try {
        console.log(`[Outreach] Attempting generation with model: ${modelName}`);
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                emailSubject: {
                  type: Type.STRING,
                  description: 'A compelling, institutional-grade email subject line.'
                },
                emailBody: {
                  type: Type.STRING,
                  description: 'The complete, professionally drafted email body with spacing, personalized details, comps woven in, and signature.'
                },
                strategicRationale: {
                  type: Type.STRING,
                  description: 'A 2-3 sentence strategic broker explanation summarizing why this property is prime for a transaction right now.'
                },
                marketConditions: {
                  type: Type.STRING,
                  description: 'A brief summary of the submarket conditions that were integrated.'
                }
              },
              required: ['emailSubject', 'emailBody', 'strategicRationale', 'marketConditions']
            }
          }
        });

        if (response && response.text) {
          responseText = response.text;
          console.log(`[Outreach] Generation succeeded with model: ${modelName}`);
          break;
        }
      } catch (err: any) {
        console.warn(`[Outreach] Model ${modelName} failed:`, err.message || err);
        lastError = err;
      }
    }

    if (!responseText) {
      const parsedError = lastError?.message || JSON.stringify(lastError);
      throw new Error(`All generation models failed. Last error: ${parsedError}`);
    }

    const responseData = JSON.parse(responseText.trim());

    res.json({
      success: true,
      data: {
        ...responseData,
        selectedCompsUsed: comps
      }
    });
  } catch (error: any) {
    console.error('Error generating outreach:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// -------------------------------------------------------------
// VITE OR STATIC ASSETS ROUTING (Production vs Development)
// -------------------------------------------------------------

async function start() {
  if (process.env.NODE_ENV !== 'production') {
    // Integrate Vite dev server middleware
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Serve static production assets
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    
    // SPA fallback for client routing
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Start Server on PORT 3000
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CRE Outreach Platform running on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
});
