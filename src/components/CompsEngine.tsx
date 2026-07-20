/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Transaction } from '../types.js';
import { Sparkles, Sliders, CheckSquare, Square, TrendingUp, Info, HelpCircle, CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';

interface CompMatch {
  transaction: Transaction;
  similarityScore: number;
  metrics: {
    sizeDiffPercent: number;
    valueDiffPercent: number;
    capDiffPercent: number;
  };
}

interface CompsEngineProps {
  targetAsset: Transaction | null;
  transactions: Transaction[];
  onSetTargetAsset: (tx: Transaction) => void;
  selectedCompIds: string[];
  onToggleCompSelection: (id: string) => void;
  onSetSelectedCompIds: (ids: string[]) => void;
}

export default function CompsEngine({
  targetAsset,
  transactions,
  onSetTargetAsset,
  selectedCompIds,
  onToggleCompSelection,
  onSetSelectedCompIds
}: CompsEngineProps) {
  const [comps, setComps] = useState<CompMatch[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [sizeTolerance, setSizeTolerance] = useState<number>(0.35);
  const [capRateTolerance, setCapRateTolerance] = useState<number>(0.015);
  const [showConfig, setShowConfig] = useState<boolean>(false);

  // Fetch Comps when Target Asset or Tolerances change
  useEffect(() => {
    if (!targetAsset) return;

    const fetchComps = async () => {
      setLoading(true);
      try {
        const response = await fetch('/api/comps', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targetId: targetAsset.id,
            sizeTolerance,
            capRateTolerance
          })
        });
        const json = await response.json();
        if (json.success) {
          setComps(json.comps);
          // By default, auto-select the top 3 highest matches to save user effort!
          const topIds = json.comps
            .slice(0, 3)
            .map((c: CompMatch) => c.transaction.id);
          onSetSelectedCompIds(topIds);
        }
      } catch (error) {
        console.error('Error fetching comps:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchComps();
  }, [targetAsset, sizeTolerance, capRateTolerance]);

  // Select/Unselect All Comps
  const handleSelectAll = () => {
    if (selectedCompIds.length === comps.length) {
      onSetSelectedCompIds([]);
    } else {
      onSetSelectedCompIds(comps.map((c) => c.transaction.id));
    }
  };

  // Calculations for selected comps averages
  const selectedCompsData = comps.filter((c) => selectedCompIds.includes(c.transaction.id));
  const avgCapRate = selectedCompsData.length
    ? selectedCompsData.reduce((acc, c) => acc + c.transaction.capRate, 0) / selectedCompsData.length
    : 0;
  const avgValue = selectedCompsData.length
    ? selectedCompsData.reduce((acc, c) => acc + c.transaction.propertyValue, 0) / selectedCompsData.length
    : 0;
  const avgPricePerSF = selectedCompsData.length
    ? selectedCompsData.reduce((acc, c) => acc + (c.transaction.propertyValue / c.transaction.squareFeet), 0) / selectedCompsData.length
    : 0;

  return (
    <div className="glass-panel rounded-xl p-5 shadow-2xl flex flex-col gap-5 h-full">
      {/* Engine Title Header */}
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4.5 w-4.5 text-amber-500 animate-pulse" />
          <div>
            <h2 className="text-sm font-semibold text-white font-display uppercase tracking-wider">Comparable Assets (Comps Engine)</h2>
            <p className="text-[10px] text-slate-400">Surface highly relevant market transactions automatically</p>
          </div>
        </div>
        <button
          onClick={() => setShowConfig(!showConfig)}
          className={`p-1.5 rounded transition-all border cursor-pointer ${
            showConfig
              ? 'bg-amber-500/10 border-amber-500/50 text-amber-400'
              : 'border-white/10 text-slate-400 hover:text-slate-200 hover:border-white/20'
          }`}
          title="Configure Comps Matching Tolerances"
        >
          <Sliders className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Target Asset Selection Banner */}
      <div className="flex flex-col gap-2">
        <label className="text-xs font-semibold text-slate-400">Target Outreach Asset</label>
        {targetAsset ? (
          <div className="bg-amber-500/5 border border-amber-500/20 p-3.5 rounded-lg flex items-center justify-between gap-3 shadow-lg shadow-amber-900/10 backdrop-blur-sm">
            <div className="flex-1 min-w-0">
              <div className="text-[9px] font-mono text-amber-500 font-semibold tracking-wider uppercase mb-0.5">TARGET DEFINED</div>
              <h3 className="text-xs font-bold text-white truncate font-display">{targetAsset.address}</h3>
              <p className="text-[10px] text-slate-400 truncate mt-0.5">
                {targetAsset.submarket} • {targetAsset.propertyType} • {targetAsset.squareFeet.toLocaleString()} SF
              </p>
            </div>
            <div className="text-right font-mono text-xs shrink-0 bg-slate-950/60 border border-white/5 px-2.5 py-1.5 rounded">
              <div className="text-white font-bold">${(targetAsset.propertyValue / 1000000).toFixed(1)}M</div>
              <div className="text-amber-400 text-[10px] font-semibold">{(targetAsset.capRate * 100).toFixed(2)}% Cap</div>
            </div>
          </div>
        ) : (
          <div className="bg-slate-950/40 border border-white/5 p-4 rounded-lg text-center flex flex-col items-center justify-center py-6 gap-2 backdrop-blur-sm">
            <HelpCircle className="h-6 w-6 text-slate-500 animate-bounce" />
            <div className="text-xs text-slate-300 font-medium">No target asset selected.</div>
            <p className="text-[10px] text-slate-500 max-w-xs">
              Click any property pin on the Heat Map or select an item from the transaction database to initiate our AI comps algorithm.
            </p>
            <select
              onChange={(e) => {
                const found = transactions.find((t) => t.id === e.target.value);
                if (found) onSetTargetAsset(found);
              }}
              className="mt-3 bg-slate-950 border border-white/10 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500 w-full max-w-xs cursor-pointer"
              defaultValue=""
            >
              <option value="" disabled>Or pick a database building...</option>
              {transactions.slice(0, 15).map((t) => (
                <option key={`target-picker-${t.id}`} value={t.id}>
                  {t.address} ({t.submarket})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Dynamic Matching Config Parameters */}
      {showConfig && targetAsset && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-slate-950/50 border border-white/5 p-3.5 rounded-lg flex flex-col gap-3 backdrop-blur-sm"
        >
          <div className="text-xs font-semibold text-slate-200 font-display">Engine Tuning Parameters</div>
          
          {/* Size tolerance */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-[10px] font-mono">
              <span className="text-slate-400">Size Tolerance (+/-)</span>
              <span className="text-amber-500 font-bold">{(sizeTolerance * 100).toFixed(0)}%</span>
            </div>
            <input
              type="range"
              min="0.10"
              max="0.60"
              step="0.05"
              value={sizeTolerance}
              onChange={(e) => setSizeTolerance(parseFloat(e.target.value))}
              className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
            />
            <span className="text-[8px] text-slate-500">
              Matches buildings within {(targetAsset.squareFeet * (1 - sizeTolerance)).toLocaleString(undefined, {maximumFractionDigits: 0})} to {(targetAsset.squareFeet * (1 + sizeTolerance)).toLocaleString(undefined, {maximumFractionDigits: 0})} SF
            </span>
          </div>

          {/* Cap rate tolerance */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between text-[10px] font-mono">
              <span className="text-slate-400">Cap Rate Tolerance (+/-)</span>
              <span className="text-amber-500 font-bold">{(capRateTolerance * 100).toFixed(2)}%</span>
            </div>
            <input
              type="range"
              min="0.005"
              max="0.035"
              step="0.002"
              value={capRateTolerance}
              onChange={(e) => setCapRateTolerance(parseFloat(e.target.value))}
              className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
            />
            <span className="text-[8px] text-slate-500">
              Matches capitalization rates between {((targetAsset.capRate - capRateTolerance) * 100).toFixed(1)}% to {((targetAsset.capRate + capRateTolerance) * 100).toFixed(1)}%
            </span>
          </div>
        </motion.div>
      )}

      {/* Cited Comps Performance Dashboard */}
      {targetAsset && comps.length > 0 && (
        <div className="bg-white/5 border border-white/5 p-3 rounded-lg font-mono text-xs backdrop-blur-sm">
          <div className="text-[10px] text-slate-300 font-semibold mb-2 flex items-center gap-1 uppercase">
            <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
            <span>Aggregate Market Metrics ({selectedCompIds.length} Cited)</span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-slate-950/40 p-1.5 rounded border border-white/5">
              <div className="text-[8px] text-slate-500">AVG VALUE</div>
              <div className="text-white font-bold mt-0.5">
                {avgValue ? `$${(avgValue / 1000000).toFixed(1)}M` : 'N/A'}
              </div>
            </div>
            <div className="bg-slate-950/40 p-1.5 rounded border border-white/5">
              <div className="text-[8px] text-slate-500">AVG CAP RATE</div>
              <div className="text-amber-400 font-bold mt-0.5">
                {avgCapRate ? `${(avgCapRate * 100).toFixed(2)}%` : 'N/A'}
              </div>
            </div>
            <div className="bg-slate-950/40 p-1.5 rounded border border-white/5">
              <div className="text-[8px] text-slate-500">AVG PRICE/SF</div>
              <div className="text-emerald-400 font-bold mt-0.5">
                {avgPricePerSF ? `$${avgPricePerSF.toFixed(0)}/SF` : 'N/A'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Surfaced comps matching list */}
      {targetAsset && (
        <div className="flex-1 flex flex-col gap-2 overflow-y-auto max-h-[320px] pr-1 scrollbar-thin">
          <div className="flex justify-between items-center text-[10px] font-bold text-slate-500 px-1">
            <span>SURFACED DEALS ({comps.length} MATCHES)</span>
            {comps.length > 0 && (
              <button
                onClick={handleSelectAll}
                className="text-amber-500 hover:text-amber-400 transition-colors cursor-pointer"
              >
                {selectedCompIds.length === comps.length ? 'Deselect All' : 'Select All'}
              </button>
            )}
          </div>

          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center py-8 gap-2">
              <div className="h-5 w-5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
              <div className="text-[10px] text-slate-500 font-mono">Running Proprietary Matcher...</div>
            </div>
          ) : comps.length === 0 ? (
            <div className="bg-slate-950/40 border border-white/5 p-6 rounded-lg text-center text-xs text-slate-400 backdrop-blur-sm">
              No matching database deals found inside current matching tolerances. Try expanding tolerances using the slider parameters config panel above.
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {comps.map((item) => {
                const isSelected = selectedCompIds.includes(item.transaction.id);
                const isDirectSubmarket = item.transaction.submarket === targetAsset.submarket;
                
                return (
                  <div
                    key={`comp-card-${item.transaction.id}`}
                    onClick={() => onToggleCompSelection(item.transaction.id)}
                    className={`p-3 rounded-lg border transition-all cursor-pointer flex items-start gap-3 select-none ${
                      isSelected
                        ? 'bg-amber-500/10 border-amber-500/30 shadow-md shadow-amber-950/20'
                        : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10'
                    }`}
                  >
                    {/* Checkbox */}
                    <div className="mt-0.5 shrink-0">
                      {isSelected ? (
                        <CheckSquare className="h-4 w-4 text-amber-500" />
                      ) : (
                        <Square className="h-4 w-4 text-slate-600" />
                      )}
                    </div>

                    {/* Deal specs */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[9px] font-bold text-slate-200">
                          {item.transaction.address}
                        </span>
                        {isDirectSubmarket && (
                          <span className="text-[8px] bg-amber-500/10 text-amber-400 border border-amber-500/20 font-mono px-1 rounded">
                            Same Submarket
                          </span>
                        )}
                        <span className="text-[8px] bg-slate-950 border border-white/5 text-slate-400 px-1 rounded font-mono">
                          {item.similarityScore}% Match
                        </span>
                      </div>
                      <p className="text-[9px] text-slate-400 truncate mt-0.5">
                        {item.transaction.propertyType} • {item.transaction.squareFeet.toLocaleString()} SF • {item.transaction.dealStatus === 'Closed' ? `Closed ${item.transaction.transactionDate}` : 'Marketing Active'}
                      </p>
                      
                      {/* Metric Drift Tags */}
                      <div className="flex items-center gap-2 mt-1.5 font-mono text-[8px] text-slate-500">
                        <span>PRICE: <span className={item.metrics.valueDiffPercent > 0 ? 'text-emerald-400' : 'text-slate-400'}>{item.metrics.valueDiffPercent > 0 ? '+' : ''}{item.metrics.valueDiffPercent}%</span></span>
                        <span>SF: <span className={item.metrics.sizeDiffPercent > 0 ? 'text-sky-400' : 'text-slate-400'}>{item.metrics.sizeDiffPercent > 0 ? '+' : ''}{item.metrics.sizeDiffPercent}%</span></span>
                        <span>CAP: <span className={item.metrics.capDiffPercent > 0 ? 'text-amber-400' : 'text-slate-400'}>{item.metrics.capDiffPercent > 0 ? '+' : ''}{item.metrics.capDiffPercent.toFixed(1)}%</span></span>
                      </div>
                    </div>

                    {/* Value label */}
                    <div className="text-right shrink-0 font-mono text-[10px]">
                      <div className="font-bold text-slate-200">${(item.transaction.propertyValue / 1000000).toFixed(1)}M</div>
                      <div className="text-slate-500">{(item.transaction.capRate * 100).toFixed(2)}% Cap</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
