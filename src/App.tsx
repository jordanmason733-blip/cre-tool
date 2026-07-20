/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Transaction, FinancialFilters } from './types.js';
import InteractiveMap from './components/InteractiveMap.js';
import FilterControls from './components/FilterControls.js';
import CompsEngine from './components/CompsEngine.js';
import OutreachWorkspace from './components/OutreachWorkspace.js';
import TransactionList from './components/TransactionList.js';
import AcrisLookup from './components/AcrisLookup.js';
import { Building, Sliders, Map, Mail, Info, FileText, Globe, Database } from 'lucide-react';

const DEFAULT_FILTERS: FinancialFilters = {
  propertyType: 'All',
  dealStatus: 'All',
  minCapRate: 0.030,
  maxCapRate: 0.080,
  minPrice: 5000000,
  maxPrice: 200000000,
  minNoi: 200000,
  maxNoi: 12000000
};

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([]);
  const [filters, setFilters] = useState<FinancialFilters>(DEFAULT_FILTERS);
  
  // Selection States
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [targetTransaction, setTargetTransaction] = useState<Transaction | null>(null);
  const [selectedCompIds, setSelectedCompIds] = useState<string[]>([]);
  const [heatmapMode, setHeatmapMode] = useState<'volume' | 'yield' | 'pins'>('pins');
  const [loading, setLoading] = useState<boolean>(true);
  const [activeSpecTab, setActiveSpecTab] = useState<'specs' | 'acris'>('specs');

  // Fetch all transactions on mount
  useEffect(() => {
    const fetchTransactions = async () => {
      setLoading(true);
      try {
        const response = await fetch('/api/transactions');
        const json = await response.json();
        if (json.success) {
          setTransactions(json.data);
          // By default, focus the first property
          if (json.data.length > 0) {
            setSelectedTransaction(json.data[0]);
            setTargetTransaction(json.data[0]); // Default first target
          }
        }
      } catch (error) {
        console.error('Error loading transaction database:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchTransactions();
  }, []);

  // Sync and apply client-side filtering whenever transactions or filters change
  useEffect(() => {
    let result = [...transactions];

    // 1. Property Type
    if (filters.propertyType !== 'All') {
      result = result.filter((t) => t.propertyType === filters.propertyType);
    }

    // 2. Deal Status
    if (filters.dealStatus !== 'All') {
      result = result.filter((t) => t.dealStatus === filters.dealStatus);
    }

    // 3. Cap Rate range
    result = result.filter((t) => t.capRate >= filters.minCapRate && t.capRate <= filters.maxCapRate);

    // 4. Property Value price range
    result = result.filter((t) => t.propertyValue >= filters.minPrice && t.propertyValue <= filters.maxPrice);

    // 5. NOI range
    result = result.filter((t) => t.noi >= filters.minNoi && t.noi <= filters.maxNoi);

    setFilteredTransactions(result);

    // If the currently selected transaction no longer matches filters, clear it or pick first matching
    if (selectedTransaction && !result.some((t) => t.id === selectedTransaction.id)) {
      setSelectedTransaction(result.length > 0 ? result[0] : null);
    }
  }, [transactions, filters]);

  // Handle setting a transaction as the main outreach target
  const handleSetTargetTransaction = (tx: Transaction) => {
    setTargetTransaction(tx);
    setSelectedTransaction(tx);
    // Clear previously cited comps so the comps engine starts fresh for the new target
    setSelectedCompIds([]);
  };

  // Toggle checklist selection for cited comps in outreach
  const handleToggleCompSelection = (id: string) => {
    setSelectedCompIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 flex flex-col font-sans relative overflow-x-hidden">
      {/* Background Radial Glow Dots for Frosted Glass Theme */}
      <div className="absolute top-12 left-12 w-96 h-96 bg-amber-500/15 rounded-full blur-[120px] pointer-events-none z-0"></div>
      <div className="absolute bottom-24 right-48 w-80 h-80 bg-blue-500/10 rounded-full blur-[100px] pointer-events-none z-0"></div>
      <div className="absolute top-1/2 left-2/3 w-72 h-72 bg-purple-500/10 rounded-full blur-[100px] pointer-events-none z-0"></div>

      {/* 1. Global Navigation Top Header */}
      <header className="bg-slate-900/40 backdrop-blur-xl border-b border-white/10 px-6 py-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 z-50 relative">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-amber-500 rounded-lg flex items-center justify-center shadow-lg shadow-amber-500/20">
            <div className="w-4 h-4 border-2 border-white rounded-sm"></div>
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2 font-display">
              STRATOS<span className="font-light opacity-60">INTELLIGENCE</span>
              <span className="text-[10px] font-mono bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded border border-amber-500/20 font-normal">
                CRE INTEL ENGINE
              </span>
            </h1>
            <p className="text-xs text-slate-400 font-sans mt-0.5">Heatmap visualization, automated asset comparability, and AI landlord outreach campaigns</p>
          </div>
        </div>

        {/* Global Stats indicators */}
        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="bg-white/5 border border-white/10 px-3.5 py-1.5 rounded-lg backdrop-blur-md">
            <span className="text-slate-400">SERVER STATUS: </span>
            <span className="text-emerald-400 font-bold">ONLINE</span>
          </div>
          <div className="bg-white/5 border border-white/10 px-3.5 py-1.5 rounded-lg backdrop-blur-md">
            <span className="text-slate-400">DATABASE: </span>
            <span className="text-amber-400 font-bold">{transactions.length} DEALS</span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 relative z-10">
          <div className="h-8 w-8 border-3 border-amber-500 border-t-transparent rounded-full animate-spin" />
          <div className="text-xs font-mono text-slate-400">Accessing proprietary transactions ledger...</div>
        </div>
      ) : (
        <main className="flex-1 p-6 flex flex-col gap-6 max-w-7xl mx-auto w-full relative z-10">
          
          {/* Top Deck: Map, Controls, Filters & Comps */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            
            {/* Interactive Heat Map - Span 8 */}
            <div className="lg:col-span-8 flex flex-col">
              <InteractiveMap
                transactions={transactions}
                filteredTransactions={filteredTransactions}
                selectedTransaction={selectedTransaction}
                onSelectTransaction={setSelectedTransaction}
                targetTransaction={targetTransaction}
                onSetTargetTransaction={handleSetTargetTransaction}
                heatmapMode={heatmapMode}
                setHeatmapMode={setHeatmapMode}
              />
            </div>

            {/* Filters Sidebar - Span 4 */}
            <div className="lg:col-span-4 flex flex-col">
              <FilterControls
                filters={filters}
                onChangeFilters={setFilters}
                onResetFilters={() => setFilters(DEFAULT_FILTERS)}
                totalCount={transactions.length}
                filteredCount={filteredTransactions.length}
              />
            </div>
          </div>

          {/* Symmetrical Middle Deck: Selected Asset Focus & Comps Engine */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            
            {/* Selected Property Full Specs/ACRIS Details (Span 4) */}
            <div className="lg:col-span-4 glass-panel rounded-xl p-5 shadow-2xl flex flex-col gap-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  {activeSpecTab === 'specs' ? (
                    <FileText className="h-4 w-4 text-amber-500" />
                  ) : (
                    <Database className="h-4 w-4 text-amber-500" />
                  )}
                  <h2 className="text-sm font-semibold text-slate-100 font-display uppercase tracking-wider">
                    {activeSpecTab === 'specs' ? 'Asset Specs' : 'NYC ACRIS Audit'}
                  </h2>
                </div>
                <div className="flex bg-slate-950/60 p-0.5 rounded border border-white/5 text-[9px] font-mono">
                  <button
                    onClick={() => setActiveSpecTab('specs')}
                    className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                      activeSpecTab === 'specs' ? 'bg-amber-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    SPECS
                  </button>
                  <button
                    onClick={() => setActiveSpecTab('acris')}
                    className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                      activeSpecTab === 'acris' ? 'bg-amber-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    ACRIS
                  </button>
                </div>
              </div>

              {selectedTransaction ? (
                <div className="flex-1 flex flex-col justify-between">
                  {activeSpecTab === 'specs' ? (
                    <div className="space-y-3.5">
                      <div>
                        <h3 className="text-base font-bold text-white font-display">{selectedTransaction.address}</h3>
                        <p className="text-xs text-slate-400 font-mono mt-0.5">{selectedTransaction.submarket}, New York</p>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className="bg-slate-950/60 p-2.5 rounded border border-white/5 font-mono text-xs">
                          <div className="text-[8px] text-slate-500">PROPERTY VALUE</div>
                          <div className="text-white font-bold mt-0.5">${(selectedTransaction.propertyValue / 1000000).toFixed(1)}M</div>
                        </div>
                        <div className="bg-slate-950/60 p-2.5 rounded border border-white/5 font-mono text-xs">
                          <div className="text-[8px] text-slate-500">IMPLIED YIELD (CAP)</div>
                          <div className="text-amber-400 font-bold mt-0.5">{(selectedTransaction.capRate * 100).toFixed(2)}%</div>
                        </div>
                        <div className="bg-slate-950/60 p-2.5 rounded border border-white/5 font-mono text-xs">
                          <div className="text-[8px] text-slate-500">NET OPERATING INCOME</div>
                          <div className="text-white font-bold mt-0.5">${(selectedTransaction.noi / 1000000).toFixed(2)}M</div>
                        </div>
                        <div className="bg-slate-950/60 p-2.5 rounded border border-white/5 font-mono text-xs">
                          <div className="text-[8px] text-slate-500">BUILDING SIZE</div>
                          <div className="text-sky-400 mt-0.5">{selectedTransaction.squareFeet.toLocaleString()} SF</div>
                        </div>
                      </div>

                      <div className="bg-white/5 border border-white/5 p-3 rounded-lg text-xs leading-relaxed text-slate-300 backdrop-blur-sm">
                        <span className="font-semibold text-slate-200 block mb-1">Asset Overview:</span>
                        {selectedTransaction.description}
                      </div>

                      <div className="space-y-1">
                        <div className="text-[9px] font-mono text-slate-500">RECORDED LANDLORD INFORMATION</div>
                        <div className="bg-slate-950/40 px-3 py-2 rounded border border-white/5 text-xs flex justify-between items-center backdrop-blur-sm">
                          <span className="text-slate-300 font-medium">{selectedTransaction.owner}</span>
                          <span className="text-[10px] font-mono text-slate-500 font-bold">Zip: {selectedTransaction.zipCode}</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <AcrisLookup transaction={selectedTransaction} embedded={true} />
                  )}

                  {activeSpecTab === 'specs' && (
                    <div className="pt-4 border-t border-white/10 mt-4 flex gap-2">
                      <button
                        onClick={() => handleSetTargetTransaction(selectedTransaction)}
                        className={`flex-1 py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          targetTransaction?.id === selectedTransaction.id
                            ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-lg shadow-amber-900/30'
                            : 'glass-button text-slate-200'
                        }`}
                      >
                        <Building className="h-3.5 w-3.5" />
                        {targetTransaction?.id === selectedTransaction.id ? 'Target Selected' : 'Set as Outreach Target'}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center text-xs text-slate-500 italic py-12">
                  No property focused. Select a location pin from the map or database table above.
                </div>
              )}
            </div>

            {/* Automatic Comps Matcher (Span 8) */}
            <div className="lg:col-span-8">
              <CompsEngine
                targetAsset={targetTransaction}
                transactions={transactions}
                onSetTargetAsset={handleSetTargetTransaction}
                selectedCompIds={selectedCompIds}
                onToggleCompSelection={handleToggleCompSelection}
                onSetSelectedCompIds={setSelectedCompIds}
              />
            </div>
          </div>

          {/* Lower Deck: AI Outreach Workspace */}
          <div className="grid grid-cols-1 gap-6">
            <OutreachWorkspace
              targetAsset={targetTransaction}
              selectedCompIds={selectedCompIds}
              transactions={transactions}
            />
          </div>

          {/* Bottom Deck: Full Transactions Ledger Grid */}
          <div className="grid grid-cols-1 gap-6">
            <TransactionList
              transactions={transactions}
              filteredTransactions={filteredTransactions}
              selectedTransaction={selectedTransaction}
              onSelectTransaction={setSelectedTransaction}
              targetTransaction={targetTransaction}
              onSetTargetTransaction={handleSetTargetTransaction}
            />
          </div>
        </main>
      )}

      {/* Global Disclaimer Footer */}
      <footer className="bg-slate-900/40 backdrop-blur-md border-t border-white/10 py-6 px-6 text-center text-xs text-slate-500 font-mono mt-12 relative z-10">
        <div className="max-w-4xl mx-auto space-y-2">
          <p>© 2026 Stratos Intelligence. Proprietary and Confidential Internal Platform.</p>
          <p className="text-[10px] text-slate-600 leading-relaxed">
            All transaction, cap-rate, and submarket data displayed inside this interface represents proprietary intellectual assets compiled from closed advisory records and public marketing directories. AI generated content leverages the advanced Google Gemini 3.5-flash model through a secure server-side API key proxy layer.
          </p>
        </div>
      </footer>
    </div>
  );
}
