import React, { useState, useEffect } from 'react';
import { Transaction } from '../types.js';
import { Database, Search, RefreshCw, AlertCircle, FileText, CheckCircle2, ShieldCheck, ExternalLink } from 'lucide-react';

interface AcrisLookupProps {
  transaction: Transaction | null;
  embedded?: boolean;
}

interface AcrisRecord {
  documentId: string;
  docType: string;
  documentDate: string | null;
  recordedDate: string | null;
  amount: number;
  percentTransferred: number | null;
  borough: string | null;
  block: string | null;
  lot: string | null;
  streetNumber: string;
  streetName: string;
  grantors: string[];
  grantees: string[];
}

// Utility to parse standard address into street number and street name
function parseAddress(address: string) {
  if (!address) return { streetNumber: '', streetName: '' };
  
  const parts = address.trim().split(/\s+/);
  if (parts.length === 0) return { streetNumber: '', streetName: '' };
  
  // First part is usually the street number (e.g., "605", "525", "32-02")
  const streetNumber = parts[0];
  
  // Slices off common suffixes for looser and higher-percentage matching in Socrata LIKE
  const suffixes = ['avenue', 'street', 'st', 'ave', 'road', 'rd', 'place', 'pl', 'boulevard', 'blvd', 'way', 'lane', 'ln', 'court', 'ct', 'dr', 'drive'];
  let streetNameParts = parts.slice(1);
  
  let cleanedParts = streetNameParts.map(p => p.toUpperCase().replace(/[.,]/g, ''));
  if (cleanedParts.length > 0 && suffixes.includes(cleanedParts[cleanedParts.length - 1].toLowerCase())) {
    cleanedParts = cleanedParts.slice(0, -1);
  }
  
  // Clean up directionals if needed (e.g., "W" -> "WEST", "E" -> "EAST")
  cleanedParts = cleanedParts.map(p => {
    if (p === 'W') return 'WEST';
    if (p === 'E') return 'EAST';
    if (p === 'N') return 'NORTH';
    if (p === 'S') return 'SOUTH';
    return p;
  });

  const streetName = cleanedParts.join(' ');
  return { streetNumber, streetName };
}

export default function AcrisLookup({ transaction, embedded = false }: AcrisLookupProps) {
  const [streetNumber, setStreetNumber] = useState<string>('');
  const [streetName, setStreetName] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [records, setRecords] = useState<AcrisRecord[]>([]);
  const [searchedAddress, setSearchedAddress] = useState<string>('');
  const [hasSearched, setHasSearched] = useState<boolean>(false);

  // Sync with selected transaction
  useEffect(() => {
    if (transaction) {
      const parsed = parseAddress(transaction.address);
      setStreetNumber(parsed.streetNumber);
      setStreetName(parsed.streetName);
      setRecords([]);
      setHasSearched(false);
      setError(null);
    }
  }, [transaction]);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!streetNumber || !streetName) return;

    setLoading(true);
    setError(null);
    setHasSearched(true);
    setSearchedAddress(`${streetNumber} ${streetName}`);

    try {
      const response = await fetch(
        `/api/acris?streetNumber=${encodeURIComponent(streetNumber.trim())}&streetName=${encodeURIComponent(streetName.trim())}`
      );
      const json = await response.json();
      
      if (json.success) {
        setRecords(json.data);
      } else {
        setError(json.error || 'Failed to query public ACRIS index.');
      }
    } catch (err: any) {
      console.error(err);
      setError('Connection failure. NYC Open Data server might be temporarily unresponsive.');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (val: number) => {
    if (val === 0) return 'N/A';
    if (val >= 1000000) {
      return `$${(val / 1000000).toFixed(2)}M`;
    }
    return `$${val.toLocaleString()}`;
  };

  // Find if there is a deed matching our database value roughly to verify accuracy
  const matchedDeed = records.find(
    r => r.docType.includes('DEED') && Math.abs(r.amount - (transaction?.propertyValue || 0)) / (transaction?.propertyValue || 1) < 0.15
  );

  return (
    <div 
      className={embedded ? "flex flex-col gap-4 relative" : "glass-panel rounded-xl p-5 shadow-2xl flex flex-col gap-4 relative overflow-hidden"} 
      id="acris-panel"
    >
      {/* Background radial accent */}
      {!embedded && <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/5 rounded-full blur-3xl pointer-events-none"></div>}

      {/* Header */}
      {!embedded && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
              <Database className="h-4.5 w-4.5 text-amber-500" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-wider uppercase font-display">Live NYC ACRIS Integration</h2>
              <p className="text-[10px] text-slate-400 font-sans">Verify asset values & grant deeds directly with NY register public files</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono text-slate-500 px-2 py-0.5 rounded bg-slate-950/50 border border-white/5">
              Socrata SODA API v2.0
            </span>
          </div>
        </div>
      )}

      {/* Input Search Form */}
      <form onSubmit={handleSearch} className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-slate-950/30 p-3.5 rounded-lg border border-white/5">
        <div className="md:col-span-3">
          <label className="block text-[9px] font-mono uppercase text-slate-500 mb-1">House Number</label>
          <input
            type="text"
            value={streetNumber}
            onChange={(e) => setStreetNumber(e.target.value)}
            placeholder="e.g. 605"
            className="w-full bg-slate-900 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-500 transition-colors"
          />
        </div>
        <div className="md:col-span-6">
          <label className="block text-[9px] font-mono uppercase text-slate-500 mb-1">Street Name Keyword</label>
          <input
            type="text"
            value={streetName}
            onChange={(e) => setStreetName(e.target.value)}
            placeholder="e.g. THIRD"
            className="w-full bg-slate-900 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-500 transition-colors"
          />
        </div>
        <div className="md:col-span-3 flex items-end">
          <button
            type="submit"
            disabled={loading || !streetNumber || !streetName}
            className="w-full bg-amber-600 hover:bg-amber-500 disabled:bg-slate-800 disabled:text-slate-600 disabled:cursor-not-allowed text-white font-bold text-xs py-2 px-3 rounded flex items-center justify-center gap-1.5 transition-all shadow-md shadow-amber-900/10 cursor-pointer"
          >
            {loading ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Search className="h-3.5 w-3.5" />
            )}
            Verify Records
          </button>
        </div>
      </form>

      {/* Main Records Display */}
      {loading ? (
        <div className="py-12 flex flex-col items-center justify-center gap-2">
          <div className="h-6 w-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-xs font-mono text-slate-400">Calling NYC Department of Finance registers...</span>
        </div>
      ) : error ? (
        <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-lg text-xs text-red-300 flex items-start gap-2.5">
          <AlertCircle className="h-4.5 w-4.5 text-red-500 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Query Interrupted</p>
            <p className="opacity-80 mt-0.5">{error}</p>
          </div>
        </div>
      ) : hasSearched ? (
        <div className="space-y-4">
          
          {/* Audit Verification Block */}
          {records.length > 0 && transaction && (
            <div className="bg-slate-950/50 rounded-lg p-3.5 border border-white/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  <span className="font-semibold text-slate-200">ACRIS Document Verification Audit</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Scanned <strong>{records.length}</strong> public filings found for <span className="text-slate-200 font-mono">{searchedAddress}</span>.
                </p>
              </div>

              {matchedDeed ? (
                <div className="bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 rounded flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  <div>
                    <div className="text-[8px] font-mono text-emerald-500 font-bold uppercase">VALUATION VERIFIED</div>
                    <div className="font-bold text-white font-mono text-[11px]">${(matchedDeed.amount / 1000000).toFixed(1)}M Deed</div>
                  </div>
                </div>
              ) : (
                <div className="bg-amber-500/10 border border-amber-500/20 px-3 py-2 rounded flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-amber-400" />
                  <div>
                    <div className="text-[8px] font-mono text-amber-500 font-bold uppercase">LEDGER MISMATCH</div>
                    <div className="text-[10px] text-slate-300">
                      {records.some(r => r.docType.includes('DEED')) 
                        ? `Public deeds show ${formatCurrency(Math.max(...records.filter(r => r.docType.includes('DEED')).map(r => r.amount)))}` 
                        : 'No active public deeds found'}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Records Table */}
          {records.length > 0 ? (
            <div className="overflow-x-auto rounded-lg border border-white/5 max-h-60 overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-900/80 text-slate-400 border-b border-white/5 font-mono text-[10px] uppercase">
                    <th className="p-2.5">Doc Type</th>
                    <th className="p-2.5">Date</th>
                    <th className="p-2.5">Amount</th>
                    <th className="p-2.5">Seller (Grantor)</th>
                    <th className="p-2.5">Buyer (Grantee)</th>
                    <th className="p-2.5 text-center">BBL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 bg-slate-950/20">
                  {records.map((rec) => {
                    const isDeed = rec.docType.includes('DEED');
                    return (
                      <tr key={rec.documentId} className="hover:bg-white/5 transition-colors">
                        <td className="p-2.5 font-mono">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                            isDeed 
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                              : 'bg-slate-800 text-slate-300 border border-white/5'
                          }`}>
                            {rec.docType}
                          </span>
                        </td>
                        <td className="p-2.5 font-mono whitespace-nowrap text-slate-400">
                          {rec.documentDate || rec.recordedDate || 'N/A'}
                        </td>
                        <td className="p-2.5 font-mono font-bold text-white">
                          {formatCurrency(rec.amount)}
                        </td>
                        <td className="p-2.5 max-w-[150px] truncate text-slate-300" title={rec.grantors.join(', ')}>
                          {rec.grantors.length > 0 ? rec.grantors[0] : 'N/A'}
                          {rec.grantors.length > 1 && <span className="text-[10px] text-slate-500 block">+{rec.grantors.length - 1} more</span>}
                        </td>
                        <td className="p-2.5 max-w-[150px] truncate text-slate-300" title={rec.grantees.join(', ')}>
                          {rec.grantees.length > 0 ? rec.grantees[0] : 'N/A'}
                          {rec.grantees.length > 1 && <span className="text-[10px] text-slate-500 block">+{rec.grantees.length - 1} more</span>}
                        </td>
                        <td className="p-2.5 text-center font-mono text-[10px] text-slate-500 whitespace-nowrap">
                          {rec.borough && rec.block && rec.lot ? `${rec.borough}-${rec.block}-${rec.lot}` : 'N/A'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="bg-slate-950/20 border border-white/5 py-8 px-4 rounded-lg text-center">
              <FileText className="h-8 w-8 text-slate-600 mx-auto mb-2" />
              <p className="text-xs text-slate-400 font-medium">No official ACRIS records found</p>
              <p className="text-[10px] text-slate-500 max-w-sm mx-auto mt-1 leading-relaxed">
                We couldn't locate active property deeds or transaction filings for house number "{streetNumber}" and street keyword "{streetName}" in NYC Registers. Try adjusting the keywords or using a broader name (e.g. 'WEST 26' instead of '26TH ST').
              </p>
            </div>
          )}

          {/* Link out to ACRIS direct */}
          <div className="flex justify-end">
            <a
              href="https://a836-acris.nyc.gov/CP/"
              target="_blank"
              referrerPolicy="no-referrer"
              className="text-[10px] font-mono text-amber-500 hover:text-amber-400 hover:underline flex items-center gap-1"
            >
              Go to official NYC ACRIS Portal <ExternalLink className="h-3 w-3" />
            </a>
          </div>

        </div>
      ) : (
        <div className="bg-slate-950/20 border border-white/5 py-10 px-4 rounded-lg text-center">
          <Database className="h-8 w-8 text-slate-600 mx-auto mb-2" />
          <p className="text-xs text-slate-300 font-medium">Ready to Auditing via ACRIS Government Files</p>
          <p className="text-[10px] text-slate-500 max-w-sm mx-auto mt-1 leading-relaxed">
            Click "Verify Records" to perform a real-time, zero-cached API query matching this address directly against official registers on NYC Open Data.
          </p>
        </div>
      )}
    </div>
  );
}
