/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Transaction, PropertyType } from '../types.js';
import { Search, ArrowUpDown, ChevronDown, ChevronUp, MapPin, DollarSign, Building, Sparkles } from 'lucide-react';

interface TransactionListProps {
  transactions: Transaction[];
  filteredTransactions: Transaction[];
  selectedTransaction: Transaction | null;
  onSelectTransaction: (tx: Transaction) => void;
  targetTransaction: Transaction | null;
  onSetTargetTransaction: (tx: Transaction) => void;
}

type SortField = 'propertyValue' | 'capRate' | 'squareFeet' | 'noi' | 'address';
type SortOrder = 'asc' | 'desc';

export default function TransactionList({
  transactions,
  filteredTransactions,
  selectedTransaction,
  onSelectTransaction,
  targetTransaction,
  onSetTargetTransaction
}: TransactionListProps) {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [sortField, setSortField] = useState<SortField>('propertyValue');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  // Multi-property text search (Address, Submarket, Owner, Zip code, PropertyType)
  const searchedTransactions = filteredTransactions.filter((tx) => {
    const term = searchTerm.toLowerCase();
    return (
      tx.address.toLowerCase().includes(term) ||
      tx.submarket.toLowerCase().includes(term) ||
      tx.owner.toLowerCase().includes(term) ||
      tx.zipCode.includes(term) ||
      tx.propertyType.toLowerCase().includes(term)
    );
  });

  // Dynamic sorting
  const sortedTransactions = [...searchedTransactions].sort((a, b) => {
    let valueA = a[sortField];
    let valueB = b[sortField];

    if (typeof valueA === 'string' && typeof valueB === 'string') {
      return sortOrder === 'asc'
        ? valueA.localeCompare(valueB)
        : valueB.localeCompare(valueA);
    }

    if (typeof valueA === 'number' && typeof valueB === 'number') {
      return sortOrder === 'asc' ? valueA - valueB : valueB - valueA;
    }

    return 0;
  });

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const formatM = (val: number) => {
    return `$${(val / 1000000).toFixed(1)}M`;
  };

  const getAssetColorClass = (type: PropertyType) => {
    switch (type) {
      case 'Office': return 'text-sky-400 bg-sky-950/40 border-sky-900';
      case 'Retail': return 'text-emerald-400 bg-emerald-950/40 border-emerald-900';
      case 'Multi-Family': return 'text-amber-400 bg-amber-950/40 border-amber-900';
      case 'Industrial': return 'text-purple-400 bg-purple-950/40 border-purple-900';
      case 'Mixed-Use': return 'text-fuchsia-400 bg-fuchsia-950/40 border-fuchsia-900';
      default: return 'text-slate-400 bg-slate-950 border-slate-900';
    }
  };

  const renderSortIndicator = (field: SortField) => {
    if (sortField !== field) return <ArrowUpDown className="h-3 w-3 opacity-40 ml-1 inline" />;
    return sortOrder === 'asc'
      ? <ChevronUp className="h-3 w-3 text-sky-400 ml-1 inline" />
      : <ChevronDown className="h-3 w-3 text-sky-400 ml-1 inline" />;
  };

  return (
    <div className="glass-panel rounded-xl p-5 shadow-2xl flex flex-col h-full">
      {/* List Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-white/10 pb-4 mb-4">
        <div>
          <h2 className="text-sm font-semibold text-white flex items-center gap-2 font-display uppercase tracking-wider">
            <Building className="h-4.5 w-4.5 text-amber-500" />
            <span>Proprietary Deals Ledger</span>
          </h2>
          <p className="text-[10px] text-slate-400 mt-0.5 font-sans">Explore active market inventory and verified closed comps</p>
        </div>

        {/* Text Search Bar */}
        <div className="relative w-full sm:w-64 shrink-0">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
          <input
            type="text"
            placeholder="Search address, submarket, owner..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950/50 border border-white/10 rounded px-2.5 py-1.5 pl-8 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors backdrop-blur-sm"
          />
        </div>
      </div>

      {/* Database Grid Table */}
      <div className="flex-1 overflow-y-auto max-h-[400px] pr-1 scrollbar-thin">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-white/10 font-mono text-[9px] text-slate-400 uppercase tracking-wider select-none">
              <th className="py-2.5 px-2 cursor-pointer hover:text-white transition-colors" onClick={() => handleSort('address')}>
                Property Spec {renderSortIndicator('address')}
              </th>
              <th className="py-2.5 px-2 text-right cursor-pointer hover:text-white transition-colors" onClick={() => handleSort('propertyValue')}>
                Value {renderSortIndicator('propertyValue')}
              </th>
              <th className="py-2.5 px-2 text-right cursor-pointer hover:text-white transition-colors" onClick={() => handleSort('capRate')}>
                Cap Rate {renderSortIndicator('capRate')}
              </th>
              <th className="py-2.5 px-2 text-right cursor-pointer hover:text-white transition-colors" onClick={() => handleSort('noi')}>
                NOI {renderSortIndicator('noi')}
              </th>
              <th className="py-2.5 px-2 text-right cursor-pointer hover:text-white transition-colors" onClick={() => handleSort('squareFeet')}>
                Size SF {renderSortIndicator('squareFeet')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-xs">
            {sortedTransactions.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-500 italic font-mono text-[10px]">
                  No commercial assets found matching search query.
                </td>
              </tr>
            ) : (
              sortedTransactions.map((tx) => {
                const isSelected = selectedTransaction?.id === tx.id;
                const isTarget = targetTransaction?.id === tx.id;

                return (
                  <tr
                    key={`ledger-row-${tx.id}`}
                    onClick={() => onSelectTransaction(tx)}
                    className={`group transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500/10'
                        : 'hover:bg-white/5'
                    }`}
                  >
                    {/* Property Specs */}
                    <td className="py-3 px-2">
                      <div className="flex items-start gap-2 max-w-[250px]">
                        <div className="mt-0.5">
                          {isTarget ? (
                            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                          ) : (
                            <MapPin className="h-3.5 w-3.5 text-slate-500 group-hover:text-amber-500 transition-colors" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-200 truncate group-hover:text-white transition-colors font-display">
                            {tx.address}
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                            <span className="text-[9px] text-slate-400">
                              {tx.submarket}
                            </span>
                            <span className={`text-[8px] px-1 py-0.2 border rounded font-semibold uppercase ${getAssetColorClass(tx.propertyType)}`}>
                              {tx.propertyType}
                            </span>
                            <span className={`text-[8px] px-1.5 py-0.2 rounded font-mono border ${
                              tx.dealStatus === 'Active Marketing'
                                ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            }`}>
                              {tx.dealStatus === 'Active Marketing' ? 'Active' : 'Closed'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Value */}
                    <td className="py-3 px-2 text-right font-mono font-bold text-slate-200">
                      {formatM(tx.propertyValue)}
                    </td>

                    {/* Cap Rate */}
                    <td className="py-3 px-2 text-right font-mono text-amber-400 font-semibold">
                      {(tx.capRate * 100).toFixed(2)}%
                    </td>

                    {/* NOI */}
                    <td className="py-3 px-2 text-right font-mono text-slate-300">
                      {formatM(tx.noi)}
                    </td>

                    {/* SF */}
                    <td className="py-3 px-2 text-right font-mono text-slate-400">
                      {tx.squareFeet.toLocaleString()}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Table Footer Stats Summary */}
      <div className="mt-3 pt-3 border-t border-white/10 text-[10px] text-slate-500 font-mono flex flex-wrap justify-between gap-2 items-center">
        <span>PROPRIETARY DATA PORTAL v2.4</span>
        <span>IMPLIED AVG CAP: <span className="text-amber-400 font-bold">5.34%</span></span>
      </div>
    </div>
  );
}
