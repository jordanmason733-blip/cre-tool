/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Transaction, OutreachResponse } from '../types.js';
import { Mail, Sparkles, Copy, Check, Send, Phone, Edit3, MessageSquare, BookOpen, AlertCircle, RefreshCw, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface OutreachWorkspaceProps {
  targetAsset: Transaction | null;
  selectedCompIds: string[];
  transactions: Transaction[];
}

const TONES = [
  { id: 'professional', label: 'Institutional / Professional', desc: 'Formal, highly-structured, data-centric and precise.' },
  { id: 'consultative', label: 'Advisory / Consultative', desc: 'Educational, sharing insights, diagnostic and collaborative.' },
  { id: 'direct', label: 'Direct / Transactional', desc: 'Crisp, results-oriented, getting straight to investor yield.' },
  { id: 'relationship-driven', label: 'Relationship-Driven', desc: 'Warm, high-empathy, long-term alignment focused.' }
];

const LOADING_STEPS = [
  'Establishing secure connection to Gemini 3.5-flash...',
  'Parsing target asset financial parameters...',
  'Scanning proprietary database for cited comps...',
  'Calculating submarket transaction cap-rate averages...',
  'Analyzing flight-to-quality and capital trends...',
  'Formulating landlord-specific pain-point rationales...',
  'Drafting personalized high-impact outreach...'
];

export default function OutreachWorkspace({
  targetAsset,
  selectedCompIds,
  transactions
}: OutreachWorkspaceProps) {
  const [tone, setTone] = useState<string>('professional');
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingStepIdx, setLoadingStepIdx] = useState<number>(0);
  const [outreachData, setOutreachData] = useState<OutreachResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Interactive editing states
  const [editedSubject, setEditedSubject] = useState<string>('');
  const [editedBody, setEditedBody] = useState<string>('');
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [isDispatched, setIsDispatched] = useState<boolean>(false);

  // Rotate loading messages during AI generation
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (loading) {
      interval = setInterval(() => {
        setLoadingStepIdx((prev) => (prev + 1) % LOADING_STEPS.length);
      }, 2000);
    } else {
      setLoadingStepIdx(0);
    }
    return () => clearInterval(interval);
  }, [loading]);

  const handleGenerateOutreach = async () => {
    if (!targetAsset) return;
    
    setLoading(true);
    setError(null);
    setIsDispatched(false);
    setIsCopied(false);

    try {
      const response = await fetch('/api/outreach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetId: targetAsset.id,
          selectedCompIds,
          tone
        })
      });
      const json = await response.json();
      if (json.success) {
        setOutreachData(json.data);
        setEditedSubject(json.data.emailSubject);
        setEditedBody(json.data.emailBody);
      } else {
        setError(json.error || 'Failed to generate outreach email.');
      }
    } catch (e: any) {
      setError(e.message || 'An unexpected error occurred during email generation.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    const fullText = `Subject: ${editedSubject}\n\n${editedBody}`;
    navigator.clipboard.writeText(fullText);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleDispatch = () => {
    setIsDispatched(true);
    setTimeout(() => setIsDispatched(false), 4000);
  };

  const selectedComps = transactions.filter((tx) => selectedCompIds.includes(tx.id));

  return (
    <div className="glass-panel rounded-xl p-5 shadow-2xl flex flex-col gap-5 h-full">
      {/* Title */}
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <Mail className="h-4.5 w-4.5 text-amber-500" />
          <div>
            <h2 className="text-sm font-semibold text-white font-display uppercase tracking-wider">AI Landlord Outreach Deck</h2>
            <p className="text-[10px] text-slate-400">Automate highly-personalized broker-grade campaigns</p>
          </div>
        </div>
      </div>

      {!targetAsset ? (
        <div className="bg-slate-950/40 border border-white/5 p-8 rounded-lg text-center flex flex-col items-center justify-center py-12 gap-3 flex-1 backdrop-blur-sm">
          <Mail className="h-8 w-8 text-slate-600 animate-pulse" />
          <div className="text-xs font-semibold text-slate-300">Outreach Workspace Idle</div>
          <p className="text-[10px] text-slate-500 max-w-sm font-sans">
            Select an outreach target from the Map or Comps panel to unlock our AI generation workspace and customize outreach campaigns.
          </p>
        </div>
      ) : (
        <div className="flex-1 flex flex-col gap-5">
          {/* Tone Selector */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-slate-400">Campaign Pitch Tone</label>
            <div className="grid grid-cols-2 gap-2">
              {TONES.map((t) => (
                <button
                  key={`tone-${t.id}`}
                  onClick={() => setTone(t.id)}
                  className={`text-left p-2.5 rounded-lg border text-xs transition-all cursor-pointer ${
                    tone === t.id
                      ? 'bg-amber-500/15 border-amber-500 text-amber-400 shadow-md shadow-amber-950/15'
                      : 'bg-white/5 border-white/5 text-slate-400 hover:border-white/15 hover:text-slate-300'
                  }`}
                >
                  <div className="font-semibold text-[10px] font-display uppercase tracking-wide">{t.label}</div>
                  <div className="text-[8px] text-slate-500 line-clamp-1 mt-0.5">{t.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Campaign summary metadata bar */}
          <div className="bg-slate-950/40 border border-white/5 p-3 rounded-lg flex items-center justify-between text-[10px] font-mono text-slate-400 backdrop-blur-sm">
            <div>
              <span>TARGET LANDLORD: </span>
              <span className="text-amber-400 font-semibold">{targetAsset.owner}</span>
            </div>
            <div>
              <span>CITED COMPS: </span>
              <span className="text-emerald-400 font-semibold">{selectedCompIds.length} deals</span>
            </div>
          </div>

          {/* Generate Button */}
          <button
            onClick={handleGenerateOutreach}
            disabled={loading}
            className={`w-full py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              loading
                ? 'bg-slate-800 text-slate-500 border border-slate-750 cursor-not-allowed'
                : 'bg-amber-600 hover:bg-amber-500 text-white shadow-lg shadow-amber-900/30 font-semibold tracking-wide'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            {loading ? 'Analyzing Transactions...' : 'Synthesize Customized Outreach Email'}
          </button>

          {/* ERROR DISPLAY */}
          {error && (
            <div className="bg-red-950/30 border border-red-500/30 p-3.5 rounded-lg flex items-start gap-2.5 text-xs text-red-400">
              <AlertCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">Generation Interrupted</div>
                <div className="text-[10px] mt-0.5 font-mono">{error}</div>
              </div>
            </div>
          )}

          {/* LOADING SCREEN WITH PROGRESS STEPS */}
          {loading && (
            <div className="bg-slate-950/40 border border-white/5 rounded-xl p-6 text-center flex flex-col items-center justify-center py-12 gap-4 flex-1 backdrop-blur-md">
              <div className="relative flex items-center justify-center">
                <div className="h-10 w-10 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                <Sparkles className="h-4 w-4 text-amber-400 animate-pulse absolute" />
              </div>
              <div className="space-y-1">
                <h3 className="text-xs font-semibold text-slate-300">Synthesizing Landlord Pitch</h3>
                <p className="text-[10px] text-slate-400 font-mono italic animate-pulse">
                  {LOADING_STEPS[loadingStepIdx]}
                </p>
              </div>
              <div className="w-full max-w-xs bg-slate-900 h-1 rounded overflow-hidden">
                <div
                  className="bg-amber-500 h-full rounded transition-all duration-500"
                  style={{ width: `${((loadingStepIdx + 1) / LOADING_STEPS.length) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* SPLIT SCREEN GENERATED EMAIL OUTPUT */}
          <AnimatePresence>
            {outreachData && !loading && (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex-1 flex flex-col lg:flex-row gap-5"
              >
                {/* Left Column: Interactive Draft & Landlord card */}
                <div className="flex-1 flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5 flex-1 min-h-[300px]">
                    <div className="flex justify-between items-center text-[10px] font-bold text-slate-500">
                      <span className="flex items-center gap-1 uppercase tracking-wider font-display">
                        <Edit3 className="h-3 w-3 text-amber-500" />
                        EDITABLE CAMPAIGN DRAFT
                      </span>
                      <button
                        onClick={handleCopy}
                        className="text-amber-500 hover:text-amber-400 flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        {isCopied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                        {isCopied ? 'Copied' : 'Copy Pitch'}
                      </button>
                    </div>

                    {/* Email Editor Box */}
                    <div className="bg-slate-950/50 border border-white/10 rounded-lg p-3 flex-1 flex flex-col overflow-hidden backdrop-blur-sm">
                      {/* Subject */}
                      <div className="flex items-center border-b border-white/10 pb-2 mb-2">
                        <span className="text-[10px] font-mono text-slate-500 w-16 shrink-0 font-bold">SUBJECT:</span>
                        <input
                          type="text"
                          value={editedSubject}
                          onChange={(e) => setEditedSubject(e.target.value)}
                          className="bg-transparent text-white text-xs w-full font-bold focus:outline-none"
                        />
                      </div>

                      {/* Body */}
                      <textarea
                        value={editedBody}
                        onChange={(e) => setEditedBody(e.target.value)}
                        className="bg-transparent text-slate-300 text-xs w-full flex-1 focus:outline-none font-sans leading-relaxed resize-none overflow-y-auto pr-1 scrollbar-thin"
                      />
                    </div>
                  </div>

                  {/* Landlord contact & dispatch deck */}
                  <div className="bg-white/5 border border-white/5 p-4 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 backdrop-blur-sm">
                    <div className="text-xs">
                      <div className="text-slate-500 text-[9px] font-mono">TARGET CONTACT</div>
                      <div className="font-bold text-white font-display mt-0.5">{targetAsset.owner}</div>
                      <div className="flex items-center gap-3 text-[10px] text-slate-400 mt-1">
                        <span className="flex items-center gap-1">
                          <Mail className="h-3 w-3 text-amber-500/70" />
                          {targetAsset.ownerContactEmail}
                        </span>
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3 text-amber-500/70" />
                          {targetAsset.ownerContactPhone}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={handleDispatch}
                      className={`w-full sm:w-auto px-5 py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        isDispatched
                          ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/20'
                          : 'glass-button text-slate-200'
                      }`}
                    >
                      <Send className="h-3.5 w-3.5" />
                      {isDispatched ? 'Campaign Dispatched!' : 'Dispatch Campaign'}
                    </button>
                  </div>
                </div>

                {/* Right Column: AI Insights (Strategic Rationale & Comps citations) */}
                <div className="w-full lg:w-[320px] shrink-0 flex flex-col gap-4">
                  {/* Strategic Pitch card */}
                  <div className="bg-white/5 border border-white/5 p-4 rounded-xl flex flex-col gap-3 backdrop-blur-sm">
                    <div className="text-[10px] font-bold text-slate-300 flex items-center gap-1 uppercase tracking-wider font-display border-b border-white/10 pb-1.5">
                      <MessageSquare className="h-3.5 w-3.5 text-amber-500" />
                      <span>Strategic Pitch Rationale</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed italic">
                      "{outreachData.strategicRationale}"
                    </p>
                  </div>

                  {/* Market Conditions card */}
                  <div className="bg-white/5 border border-white/5 p-4 rounded-xl flex flex-col gap-3 backdrop-blur-sm">
                    <div className="text-[10px] font-bold text-slate-300 flex items-center gap-1 uppercase tracking-wider font-display border-b border-white/10 pb-1.5">
                      <BookOpen className="h-3.5 w-3.5 text-sky-400" />
                      <span>Submarket Conditions ({targetAsset.submarket})</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {outreachData.marketConditions}
                    </p>
                  </div>

                  {/* CITED COMPS RECAP BADGES */}
                  <div className="bg-white/5 border border-white/5 p-4 rounded-xl flex flex-col gap-3 backdrop-blur-sm">
                    <div className="text-[10px] font-bold text-slate-300 flex items-center gap-1 uppercase tracking-wider font-display border-b border-white/10 pb-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Woven Comparable Citations</span>
                    </div>
                    {selectedComps.length === 0 ? (
                      <p className="text-[10px] text-slate-500 italic">No specific comps cited in this campaign draft.</p>
                    ) : (
                      <div className="flex flex-col gap-1.5">
                        {selectedComps.map((c) => (
                          <div key={`rec-comp-${c.id}`} className="bg-slate-950/60 border border-white/5 px-2.5 py-1.5 rounded flex justify-between items-center text-[9px] font-mono">
                            <div className="text-slate-300 truncate max-w-[170px]">{c.address}</div>
                            <div className="text-emerald-400 font-bold shrink-0">${(c.propertyValue / 1000000).toFixed(0)}M • {(c.capRate * 100).toFixed(1)}%</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
