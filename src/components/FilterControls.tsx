/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { FinancialFilters, PropertyType, DealStatus } from '../types.js';
import { SlidersHorizontal, RefreshCw, HelpCircle, DollarSign, Percent, ArrowUpDown } from 'lucide-react';

interface FilterControlsProps {
  filters: FinancialFilters;
  onChangeFilters: (filters: FinancialFilters) => void;
  onResetFilters: () => void;
  totalCount: number;
  filteredCount: number;
}

const SUBMARKETS = ['All', 'Midtown East', 'Flatiron & Chelsea', 'Financial District', 'Williamsburg & DUMBO', 'Long Island City'];
const PROPERTY_TYPES: (PropertyType | 'All')[] = ['All', 'Office', 'Multi-Family', 'Retail', 'Industrial', 'Mixed-Use'];
const DEAL_STATUSES: (DealStatus | 'All')[] = ['All', 'Active Marketing', 'Closed'];

export default function FilterControls({
  filters,
  onChangeFilters,
  onResetFilters,
  totalCount,
  filteredCount
}: FilterControlsProps) {

  // Handle simple filter updates
  const updateFilter = (key: keyof FinancialFilters, value: any) => {
    onChangeFilters({
      ...filters,
      [key]: value
    });
  };

  // Helper to format currency
  const formatM = (val: number) => {
    return `$${(val / 1000000).toFixed(1)}M`;
  };

  const formatK = (val: number) => {
    if (val >= 1000000) return `$${(val / 1000000).toFixed(1)}M`;
    return `$${(val / 1000).toFixed(0)}k`;
  };

  return (
    <div className="glass-panel rounded-xl p-5 shadow-2xl flex flex-col gap-5 h-full">
      {/* Filter Header */}
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-amber-500" />
          <h2 className="text-sm font-semibold text-white font-display uppercase tracking-wider">Financial Filtration</h2>
        </div>
        <button
          onClick={onResetFilters}
          className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1 transition-colors cursor-pointer"
          title="Reset all filters to defaults"
        >
          <RefreshCw className="h-3 w-3" />
          Reset
        </button>
      </div>

      {/* Asset Count Indicator */}
      <div className="bg-slate-950/45 border border-white/5 px-4 py-2 rounded-lg flex items-center justify-between font-mono text-xs backdrop-blur-sm">
        <span className="text-slate-400">FILTERED ASSETS</span>
        <span className="text-slate-100 font-bold">
          <span className="text-amber-400">{filteredCount}</span> <span className="text-slate-500">/</span> {totalCount}
        </span>
      </div>

      {/* 1. Property Type Selector */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-slate-400">Asset Class</label>
        <div className="grid grid-cols-3 gap-1">
          {PROPERTY_TYPES.map((type) => (
            <button
              key={`type-filter-${type}`}
              onClick={() => updateFilter('propertyType', type)}
              className={`text-[10px] py-1.5 px-2 rounded font-medium border text-center transition-all cursor-pointer ${
                filters.propertyType === type
                  ? 'bg-amber-500/15 border-amber-500 text-amber-400 font-bold'
                  : 'bg-white/5 border-white/5 text-slate-400 hover:border-white/10 hover:text-slate-200'
              }`}
            >
              {type === 'Multi-Family' ? 'Multi-Fam' : type}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Deal Status Selector */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold text-slate-400">Deal Status</label>
        <div className="grid grid-cols-3 gap-1">
          {DEAL_STATUSES.map((status) => (
            <button
              key={`status-filter-${status}`}
              onClick={() => updateFilter('dealStatus', status)}
              className={`text-[10px] py-1.5 px-2 rounded font-medium border text-center transition-all cursor-pointer ${
                filters.dealStatus === status
                  ? 'bg-emerald-500/15 border-emerald-500 text-emerald-400 font-bold'
                  : 'bg-white/5 border-white/5 text-slate-400 hover:border-white/10 hover:text-slate-200'
              }`}
            >
              {status === 'Active Marketing' ? 'Active' : status}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Cap Rate Slider (Yield) */}
      <div className="flex flex-col gap-2">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-1">
            <Percent className="h-3.5 w-3.5 text-amber-400" />
            <label className="text-xs font-semibold text-slate-300">Capitalization Rate (Yield)</label>
          </div>
          <span className="text-[10px] font-mono text-slate-400">
            {(filters.minCapRate * 100).toFixed(1)}% - {(filters.maxCapRate * 100).toFixed(1)}%
          </span>
        </div>
        <div className="flex flex-col gap-1 bg-slate-950/40 p-2.5 rounded-lg border border-white/5">
          <div className="flex items-center justify-between text-[9px] text-slate-500 mb-1">
            <span>MIN: {(filters.minCapRate * 100).toFixed(1)}%</span>
            <span>MAX: {(filters.maxCapRate * 100).toFixed(1)}%</span>
          </div>
          <div className="flex gap-2 items-center">
            <input
              type="range"
              min="0.030"
              max="0.080"
              step="0.001"
              value={filters.minCapRate}
              onChange={(e) => updateFilter('minCapRate', parseFloat(e.target.value))}
              className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
            />
            <input
              type="range"
              min="0.030"
              max="0.080"
              step="0.001"
              value={filters.maxCapRate}
              onChange={(e) => updateFilter('maxCapRate', parseFloat(e.target.value))}
              className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
            />
          </div>
        </div>
      </div>

      {/* 4. Property Value Slider */}
      <div className="flex flex-col gap-2">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-1">
            <DollarSign className="h-3.5 w-3.5 text-emerald-400" />
            <label className="text-xs font-semibold text-slate-300">Property Value (Size)</label>
          </div>
          <span className="text-[10px] font-mono text-slate-400">
            {formatM(filters.minPrice)} - {formatM(filters.maxPrice)}
          </span>
        </div>
        <div className="flex flex-col gap-1 bg-slate-950/40 p-2.5 rounded-lg border border-white/5">
          <div className="flex gap-2 items-center">
            <div className="flex-1">
              <label className="text-[8px] text-slate-500 block">MIN PRICE</label>
              <input
                type="range"
                min="5000000"
                max="200000000"
                step="2500000"
                value={filters.minPrice}
                onChange={(e) => updateFilter('minPrice', parseInt(e.target.value, 10))}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
              />
            </div>
            <div className="flex-1">
              <label className="text-[8px] text-slate-500 block text-right">MAX PRICE</label>
              <input
                type="range"
                min="5000000"
                max="200000000"
                step="2500000"
                value={filters.maxPrice}
                onChange={(e) => updateFilter('maxPrice', parseInt(e.target.value, 10))}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 5. Net Operating Income (NOI) Slider */}
      <div className="flex flex-col gap-2">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-1">
            <ArrowUpDown className="h-3.5 w-3.5 text-sky-400" />
            <label className="text-xs font-semibold text-slate-300">Net Operating Income (NOI)</label>
          </div>
          <span className="text-[10px] font-mono text-slate-400">
            {formatK(filters.minNoi)} - {formatK(filters.maxNoi)}
          </span>
        </div>
        <div className="flex flex-col gap-1 bg-slate-950/40 p-2.5 rounded-lg border border-white/5">
          <div className="flex gap-2 items-center">
            <div className="flex-1">
              <label className="text-[8px] text-slate-500 block">MIN NOI</label>
              <input
                type="range"
                min="200000"
                max="12000000"
                step="200000"
                value={filters.minNoi}
                onChange={(e) => updateFilter('minNoi', parseInt(e.target.value, 10))}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-400"
              />
            </div>
            <div className="flex-1">
              <label className="text-[8px] text-slate-500 block text-right">MAX NOI</label>
              <input
                type="range"
                min="200000"
                max="12000000"
                step="200000"
                value={filters.maxNoi}
                onChange={(e) => updateFilter('maxNoi', parseInt(e.target.value, 10))}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-400"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Advisory Insight */}
      <div className="mt-2 text-[10px] text-slate-300 bg-white/5 p-3 rounded-lg border border-white/10 border-dashed backdrop-blur-sm">
        <div className="flex items-center gap-1 font-semibold text-slate-200 mb-1">
          <HelpCircle className="h-3 w-3 text-amber-500" />
          <span>Formulating Yield Cap Ranges</span>
        </div>
        In institutional NYC submarkets, typical core cap rates hover between <span className="text-amber-400 font-bold">4.1% and 5.2%</span>. Value-add multi-family and fringe industrial logistics assets command yields up to <span className="text-emerald-400 font-bold">6.5%</span>.
      </div>
    </div>
  );
}
