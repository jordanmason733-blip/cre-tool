/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Transaction, PropertyType } from '../types.js';
import { ZoomIn, ZoomOut, Maximize2, Layers, MapPin, Sparkles, TrendingUp } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface InteractiveMapProps {
  transactions: Transaction[];
  filteredTransactions: Transaction[];
  selectedTransaction: Transaction | null;
  onSelectTransaction: (tx: Transaction) => void;
  targetTransaction: Transaction | null;
  onSetTargetTransaction: (tx: Transaction) => void;
  heatmapMode: 'volume' | 'yield' | 'pins';
  setHeatmapMode: (mode: 'volume' | 'yield' | 'pins') => void;
}

export default function InteractiveMap({
  transactions,
  filteredTransactions,
  selectedTransaction,
  onSelectTransaction,
  targetTransaction,
  onSetTargetTransaction,
  heatmapMode,
  setHeatmapMode
}: InteractiveMapProps) {
  // Map zoom and pan state
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStart = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // Map coordinate bounds
  const LAT_MIN = 40.700;
  const LAT_MAX = 40.770;
  const LNG_MIN = -74.020;
  const LNG_MAX = -73.920;

  // Converts NYC Latitude and Longitude to SVG coordinate space (800x600 px)
  const mapCoords = (lat: number, lng: number) => {
    // x mapping: Longitude from LNG_MIN to LNG_MAX mapped to 50 to 750
    const x = 50 + ((lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * 700;
    // y mapping: Latitude from LAT_MIN to LAT_MAX mapped to 550 to 50 (inverted since SVG y starts at top)
    const y = 550 - ((lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * 500;
    return { x, y };
  };

  // Zoom controls
  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 0.3, 3));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 0.3, 0.8));
  const handleResetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  // Pan controls via mouse drag
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return; // Left click only
    setIsDragging(true);
    dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan({
      x: e.clientX - dragStart.current.x,
      y: e.clientY - dragStart.current.y
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Touch controls for mobile support
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      const touch = e.touches[0];
      dragStart.current = { x: touch.clientX - pan.x, y: touch.clientY - pan.y };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || e.touches.length !== 1) return;
    const touch = e.touches[0];
    setPan({
      x: touch.clientX - dragStart.current.x,
      y: touch.clientY - dragStart.current.y
    });
  };

  // Colors for asset types
  const getAssetColorClass = (type: PropertyType) => {
    switch (type) {
      case 'Office': return 'text-sky-400 bg-sky-950 border-sky-400';
      case 'Retail': return 'text-emerald-400 bg-emerald-950 border-emerald-400';
      case 'Multi-Family': return 'text-amber-400 bg-amber-950 border-amber-400';
      case 'Industrial': return 'text-purple-400 bg-purple-950 border-purple-400';
      case 'Mixed-Use': return 'text-fuchsia-400 bg-fuchsia-950 border-fuchsia-400';
      default: return 'text-slate-400 bg-slate-950 border-slate-400';
    }
  };

  const getAssetHexColor = (type: PropertyType) => {
    switch (type) {
      case 'Office': return '#38bdf8'; // Sky
      case 'Retail': return '#34d399'; // Emerald
      case 'Multi-Family': return '#fbbf24'; // Amber
      case 'Industrial': return '#c084fc'; // Purple
      case 'Mixed-Use': return '#e879f9'; // Fuchsia
      default: return '#94a3b8';
    }
  };

  // Submarket boundaries coordinates for decorative mapping
  const submarketPolygons = {
    'Midtown East': [
      mapCoords(40.765, -73.980),
      mapCoords(40.765, -73.960),
      mapCoords(40.745, -73.965),
      mapCoords(40.745, -73.985)
    ],
    'Flatiron & Chelsea': [
      mapCoords(40.752, -74.010),
      mapCoords(40.752, -73.985),
      mapCoords(40.732, -73.985),
      mapCoords(40.732, -74.010)
    ],
    'Financial District': [
      mapCoords(40.715, -74.020),
      mapCoords(40.715, -74.000),
      mapCoords(40.700, -74.005),
      mapCoords(40.700, -74.020)
    ],
    'Williamsburg & DUMBO': [
      mapCoords(40.725, -73.968),
      mapCoords(40.725, -73.950),
      mapCoords(40.698, -73.990),
      mapCoords(40.705, -73.995)
    ],
    'Long Island City': [
      mapCoords(40.755, -73.950),
      mapCoords(40.755, -73.925),
      mapCoords(40.740, -73.925),
      mapCoords(40.740, -73.950)
    ]
  };

  return (
    <div className="relative flex flex-col h-full min-h-[450px] glass-panel rounded-xl overflow-hidden select-none shadow-2xl">
      {/* Map Header Overlay */}
      <div className="absolute top-4 left-4 right-4 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="bg-slate-950/75 backdrop-blur-md border border-white/10 px-4 py-2.5 rounded-lg shadow-lg pointer-events-auto flex items-center gap-3">
          <div className="h-2.5 w-2.5 rounded-full bg-amber-500 animate-pulse" />
          <div>
            <div className="text-xs font-semibold text-slate-100 font-display">Proprietary Map Grid</div>
            <div className="text-[10px] text-slate-400 font-mono">
              NYC Metropolitan Grid • {filteredTransactions.length} Properties Active
            </div>
          </div>
        </div>

        {/* Heatmap/Pin Selectors */}
        <div className="bg-slate-950/75 backdrop-blur-md border border-white/10 p-1 rounded-lg shadow-lg pointer-events-auto flex gap-1">
          <button
            onClick={() => setHeatmapMode('pins')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold font-display transition-all ${
              heatmapMode === 'pins'
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Display detailed asset location pins"
          >
            <MapPin className="h-3.5 w-3.5" />
            Pins
          </button>
          <button
            onClick={() => setHeatmapMode('volume')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold font-display transition-all ${
              heatmapMode === 'volume'
                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Visual heatmap based on transaction asset values"
          >
            <Sparkles className="h-3.5 w-3.5 text-red-400" />
            Capital Heat
          </button>
          <button
            onClick={() => setHeatmapMode('yield')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold font-display transition-all ${
              heatmapMode === 'yield'
                ? 'bg-amber-600/20 text-amber-400 border border-amber-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Visual heatmap based on capitalization rates (yields)"
          >
            <TrendingUp className="h-3.5 w-3.5 text-amber-400" />
            Yield Heat
          </button>
        </div>
      </div>

      {/* Floating Zoom & Pan Controls */}
      <div className="absolute bottom-4 right-4 z-10 flex flex-col gap-1.5">
        <button
          onClick={handleZoomIn}
          className="bg-slate-950/75 backdrop-blur-md hover:bg-slate-900 border border-white/10 text-slate-200 p-2 rounded-lg shadow-lg transition-all"
          title="Zoom In"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
        <button
          onClick={handleZoomOut}
          className="bg-slate-950/75 backdrop-blur-md hover:bg-slate-900 border border-white/10 text-slate-200 p-2 rounded-lg shadow-lg transition-all"
          title="Zoom Out"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
        <button
          onClick={handleResetZoom}
          className="bg-slate-950/75 backdrop-blur-md hover:bg-slate-900 border border-white/10 text-slate-200 p-2 rounded-lg shadow-lg transition-all"
          title="Recenter Map"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
      </div>

      {/* Map Legend Overlay */}
      <div className="absolute bottom-4 left-4 z-10 bg-slate-950/80 backdrop-blur-md border border-white/10 p-3.5 rounded-lg shadow-xl text-[10px] font-mono text-slate-300 w-44 pointer-events-none">
        <div className="font-semibold text-slate-100 mb-2 pb-1 border-b border-white/10 flex items-center gap-1 font-display">
          <Layers className="h-3 w-3 text-amber-500" />
          <span>Asset Class Filter</span>
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-400 inline-block" />
            <span>Office</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400 inline-block" />
            <span>Multi-Family</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 inline-block" />
            <span>Retail</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-purple-400 inline-block" />
            <span>Industrial</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-fuchsia-400 inline-block" />
            <span>Mixed-Use</span>
          </div>
        </div>
        {heatmapMode !== 'pins' && (
          <div className="mt-2.5 pt-2 border-t border-white/10">
            <div className="font-semibold text-slate-200 mb-1">Density Legend</div>
            <div className="h-2 w-full rounded bg-gradient-to-r from-blue-950 via-amber-500 to-red-500 opacity-80" />
            <div className="flex justify-between text-[8px] text-slate-400 mt-0.5">
              <span>Low</span>
              <span>Dense</span>
            </div>
          </div>
        )}
      </div>

      {/* Map Canvas with Drag & Pan event handlers */}
      <div
        ref={containerRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleMouseUp}
        className={`w-full h-full flex-1 relative cursor-grab ${
          isDragging ? 'cursor-grabbing' : ''
        }`}
      >
        <svg
          viewBox="0 0 800 600"
          className="w-full h-full object-cover select-none"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
            transition: isDragging ? 'none' : 'transform 0.15s ease-out'
          }}
        >
          {/* Defs for gradients, patterns, and shadows */}
          <defs>
            <pattern id="grid" width="40" widthUnits="userSpaceOnUse" height="40" heightUnits="userSpaceOnUse" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1e293b" strokeWidth="0.5" />
            </pattern>

            {/* Radial heat gradients for capital value heatmap */}
            <radialGradient id="capital-heat-grad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.4" />
              <stop offset="50%" stopColor="#f59e0b" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
            </radialGradient>

            {/* Radial heat gradients for yield cap rate heatmap */}
            <radialGradient id="yield-heat-grad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.45" />
              <stop offset="40%" stopColor="#f59e0b" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
            </radialGradient>

            {/* Pulsing selection animations */}
            <radialGradient id="selection-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#eab308" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#eab308" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Grid Background */}
          <rect width="800" height="600" fill="#020617" />
          <rect width="800" height="600" fill="url(#grid)" />

          {/* Water Base (Deep oceanic blue-gray background) */}
          <rect width="800" height="600" fill="#040814" />
          
          {/* Subtle underwater/geographic grid patterns */}
          <rect width="800" height="600" fill="url(#grid)" opacity="0.4" />

          {/* LANDMASSES LAYER */}
          <g id="landmasses" className="opacity-95">
            {/* 1. New Jersey (West Shore) */}
            <path
              d="M 0 0 
                 L 110 0 
                 Q 95 120 70 210 
                 T 30 350 
                 Q 10 440 25 500 
                 T 15 600 
                 L 0 600 Z"
              fill="#0d1321"
              stroke="#1e293b"
              strokeWidth="1.2"
            />
            <text x="25" y="40" fill="#334155" fontSize="8" fontFamily="sans-serif" fontWeight="bold" letterSpacing="2" opacity="0.5">NEW JERSEY</text>

            {/* 2. Brooklyn & Queens (Long Island West Shore) */}
            <path
              d="M 800 0 
                 L 570 0 
                 Q 550 80 505 193 
                 T 470 336 
                 T 400 443 
                 Q 350 490 295 536 
                 Q 250 550 204 564 
                 Q 150 580 85 600 
                 L 800 600 Z"
              fill="#0a0f1d"
              stroke="#1b253b"
              strokeWidth="1.2"
            />
            <text x="700" y="560" fill="#2d3748" fontSize="10" fontFamily="sans-serif" fontWeight="bold" letterSpacing="3" opacity="0.6">BROOKLYN</text>
            <text x="710" y="100" fill="#2d3748" fontSize="10" fontFamily="sans-serif" fontWeight="bold" letterSpacing="3" opacity="0.6">QUEENS</text>

            {/* 3. Roosevelt Island (Narrow strip in East River) */}
            <path
              d="M 535 90 
                 L 540 94 
                 L 472 181 
                 L 467 177 Z"
              fill="#111827"
              stroke="#334155"
              strokeWidth="0.8"
            />
            <text x="515" y="130" fill="#475569" fontSize="5" fontFamily="monospace" transform="rotate(-52 515 130)" opacity="0.7">ROOSEVELT IS.</text>

            {/* 4. Governors Island (Teardrop shape in Upper Bay) */}
            <ellipse
              cx="95"
              cy="580"
              rx="18"
              ry="11"
              transform="rotate(-15 95 580)"
              fill="#0f172a"
              stroke="#1e293b"
              strokeWidth="0.8"
            />
            <text x="95" y="582" fill="#475569" fontSize="4.5" fontFamily="sans-serif" textAnchor="middle" opacity="0.7">GOVERNORS IS.</text>

            {/* 5. Manhattan Island (Core Center Stage) */}
            <path
              d="M 295 50 
                 L 155 193 
                 L 106 264 
                 L 99 336 
                 L 113 407 
                 L 71 543 
                 Q 100 550 155 514 
                 Q 300 510 372 479 
                 L 386 336 
                 L 435 193 
                 L 470 86 
                 L 505 50 Z"
              fill="#121a2e"
              stroke="#334155"
              strokeWidth="1.5"
            />
          </g>

          {/* MANHATTAN GRID LINES & AVENUES (Subtle details) */}
          <g id="street-grids" opacity="0.25">
            {/* Broadway (Iconic diagonal path) */}
            <path
              d="M 316 50 
                 L 295 136 
                 L 260 300 
                 L 183 421 
                 L 92 521"
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="0.8"
              strokeDasharray="2,3"
            />
            {/* Fifth Avenue */}
            <path
              d="M 449 50 
                 L 344 193 
                 L 211 329"
              fill="none"
              stroke="#94a3b8"
              strokeWidth="0.6"
            />
            {/* West Side Highway (Inset outline west shore) */}
            <path
              d="M 285 55 
                 L 147 197 
                 L 100 268 
                 L 94 340 
                 L 108 410 
                 L 77 530"
              fill="none"
              stroke="#475569"
              strokeWidth="1"
            />
            {/* FDR Drive (Inset outline east shore) */}
            <path
              d="M 495 55 
                 L 460 90 
                 L 426 197 
                 L 378 338 
                 L 364 473 
                 Q 295 502 153 506"
              fill="none"
              stroke="#475569"
              strokeWidth="1"
            />
          </g>

          {/* CENTRAL PARK (The Green Oasis of Manhattan) */}
          <g id="central-park">
            <polygon
              points="340,50 380,50 330,140 290,140"
              fill="#14532d"
              fillOpacity="0.45"
              stroke="#166534"
              strokeWidth="0.8"
            />
            <text x="335" y="98" fill="#4ade80" fontSize="7" fontFamily="sans-serif" fontWeight="bold" transform="rotate(-60 335 98)" textAnchor="middle" opacity="0.75" letterSpacing="1">
              CENTRAL PARK
            </text>
          </g>

          {/* LANDMARKS LAYER (With subtle pulsing glows) */}
          <g id="nyc-landmarks" opacity="0.85">
            {/* Empire State Building */}
            <circle cx="330" cy="175" r="2.5" fill="#eab308" />
            <text x="334" y="178" fill="#94a3b8" fontSize="6.5" fontFamily="sans-serif" fontWeight="500">Empire State Bldg</text>

            {/* Times Square */}
            <polygon points="295,133 298,138 292,138" fill="#f43f5e" />
            <text x="286" y="130" fill="#f43f5e" fontSize="6" fontFamily="sans-serif" fontWeight="bold">TIMES SQ</text>

            {/* One World Trade Center */}
            <circle cx="110" cy="490" r="2.5" fill="#38bdf8" />
            <text x="115" y="493" fill="#94a3b8" fontSize="6.5" fontFamily="sans-serif" fontWeight="500">One WTC</text>

            {/* Wall Street */}
            <circle cx="100" cy="530" r="1.5" fill="#10b981" />
            <text x="105" y="533" fill="#64748b" fontSize="6" fontFamily="monospace">Wall St</text>
          </g>

          {/* GLOWING BRIDGES (Iconic NYC connector spans) */}
          {/* Queensboro Bridge (LIC to Midtown) */}
          <line x1="435" y1="125" x2="520" y2="120" stroke="#475569" strokeWidth="2" strokeDasharray="3,3" />
          <text x="477" y="115" fill="#64748b" fontSize="6.5" fontFamily="monospace" textAnchor="middle">Queensboro Brg</text>

          {/* Williamsburg Bridge (Williamsburg to Chelsea area East) */}
          <line x1="380" y1="350" x2="455" y2="380" stroke="#475569" strokeWidth="1.5" strokeDasharray="3,3" />
          <text x="415" y="375" fill="#64748b" fontSize="6.5" fontFamily="monospace" textAnchor="middle" transform="rotate(22 415 375)">Williamsburg Brg</text>

          {/* Manhattan Bridge (Downtown to Dumbo) */}
          <line x1="220" y1="495" x2="295" y2="536" stroke="#475569" strokeWidth="1.5" strokeDasharray="3,3" />

          {/* Brooklyn Bridge (Downtown to Brooklyn Pier) */}
          <line x1="155" y1="514" x2="245" y2="560" stroke="#475569" strokeWidth="2" strokeDasharray="3,3" />
          <text x="195" y="545" fill="#64748b" fontSize="6.5" fontFamily="monospace" textAnchor="middle" transform="rotate(26 195 545)">Brooklyn Brg</text>

          {/* SUBMARKET SECTOR SHAPES */}
          {Object.entries(submarketPolygons).map(([name, coords]) => {
            const center = coords.reduce((acc, curr) => ({ x: acc.x + curr.x / coords.length, y: acc.y + curr.y / coords.length }), { x: 0, y: 0 });
            return (
              <g key={`submarket-${name}`}>
                {/* Boundary Polygon */}
                <polygon
                  points={coords.map((c) => `${c.x},${c.y}`).join(' ')}
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="1.5"
                  strokeDasharray="5,5"
                  className="transition-colors hover:fill-slate-900/10"
                />
                {/* Boundary Label */}
                <rect
                  x={center.x - 55}
                  y={center.y - 10}
                  width="110"
                  height="20"
                  rx="4"
                  fill="#0b1329"
                  stroke="#1e293b"
                  strokeWidth="0.5"
                  opacity="0.85"
                />
                <text
                  x={center.x}
                  y={center.y + 4}
                  fill="#94a3b8"
                  fontSize="8"
                  fontFamily="sans-serif"
                  fontWeight="600"
                  textAnchor="middle"
                  className="tracking-wider uppercase"
                >
                  {name}
                </text>
              </g>
            );
          })}

          {/* HEATMAP LAYER */}
          {heatmapMode !== 'pins' && (
            <g id="heatmap-layer">
              {filteredTransactions.map((tx) => {
                const { x, y } = mapCoords(tx.latitude, tx.longitude);
                
                // Volume Heatmap: Circle size/opacity depends on Property Value
                if (heatmapMode === 'volume') {
                  const valInMillions = tx.propertyValue / 1000000;
                  const radius = Math.min(110, Math.max(30, valInMillions * 0.6));
                  return (
                    <circle
                      key={`heat-vol-${tx.id}`}
                      cx={x}
                      cy={y}
                      r={radius}
                      fill="url(#capital-heat-grad)"
                      className="transition-all duration-300"
                      style={{ mixBlendMode: 'screen' }}
                    />
                  );
                }

                // Yield Heatmap: Circle size/opacity depends on Cap Rate
                if (heatmapMode === 'yield') {
                  // Cap rates from 4.0% (small/cold) to 7.0% (large/hot)
                  const capPercentage = tx.capRate * 100;
                  const radius = Math.min(100, Math.max(30, (capPercentage - 3.5) * 22));
                  return (
                    <circle
                      key={`heat-yield-${tx.id}`}
                      cx={x}
                      cy={y}
                      r={radius}
                      fill="url(#yield-heat-grad)"
                      className="transition-all duration-300"
                      style={{ mixBlendMode: 'screen' }}
                    />
                  );
                }
                return null;
              })}
            </g>
          )}

          {/* TARGET ASSET HIGHLIGHT GLOW (Pulses in gold on the target) */}
          {targetTransaction && (
            <g id="target-highlight">
              {(() => {
                const { x, y } = mapCoords(targetTransaction.latitude, targetTransaction.longitude);
                return (
                  <g>
                    <circle
                      cx={x}
                      cy={y}
                      r="35"
                      fill="url(#selection-glow)"
                      className="animate-pulse"
                    />
                    <circle
                      cx={x}
                      cy={y}
                      r="16"
                      fill="none"
                      stroke="#eab308"
                      strokeWidth="1.5"
                      strokeDasharray="4,2"
                      className="animate-[spin_20s_linear_infinite]"
                    />
                  </g>
                );
              })()}
            </g>
          )}

          {/* PROPERTY MARKERS / PINS LAYER */}
          <g id="pins-layer">
            {filteredTransactions.map((tx) => {
              const { x, y } = mapCoords(tx.latitude, tx.longitude);
              const isSelected = selectedTransaction?.id === tx.id;
              const isTarget = targetTransaction?.id === tx.id;
              const color = getAssetHexColor(tx.propertyType);

              return (
                <g
                  key={`pin-group-${tx.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectTransaction(tx);
                  }}
                  className="cursor-pointer group"
                >
                  {/* Pin Hover/Selected Ring */}
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 14 : isTarget ? 12 : 9}
                    fill="transparent"
                    stroke={isTarget ? '#eab308' : isSelected ? '#38bdf8' : color}
                    strokeWidth={isSelected || isTarget ? 2 : 0}
                    className="transition-all duration-200 group-hover:stroke-slate-300 group-hover:stroke-[1.5]"
                  />

                  {/* Solid core dot */}
                  <circle
                    cx={x}
                    cy={y}
                    r={isTarget ? 5.5 : isSelected ? 5.5 : 4}
                    fill={isTarget ? '#eab308' : color}
                    className="transition-all duration-200 group-hover:r-[6]"
                  />

                  {/* Tiny property value labels for zoom >= 1.5 */}
                  {zoom >= 1.4 && (
                    <text
                      x={x}
                      y={y - 12}
                      fill="#f1f5f9"
                      fontSize="6.5"
                      fontFamily="monospace"
                      fontWeight="bold"
                      textAnchor="middle"
                      className="bg-slate-900 border px-1 rounded pointer-events-none"
                    >
                      ${(tx.propertyValue / 1000000).toFixed(0)}M
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Selected Property Miniature Drawer Overlay */}
      <AnimatePresence>
        {selectedTransaction && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="absolute bottom-4 left-4 right-4 z-20 bg-slate-950/85 backdrop-blur-xl border border-white/15 p-4 rounded-xl shadow-2xl pointer-events-auto max-w-2xl mx-auto"
          >
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-[9px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded border ${getAssetColorClass(selectedTransaction.propertyType)}`}>
                    {selectedTransaction.propertyType}
                  </span>
                  <span className={`text-[9px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded border ${
                    selectedTransaction.dealStatus === 'Active Marketing'
                      ? 'bg-amber-950/50 border-amber-500/50 text-amber-400'
                      : 'bg-emerald-950/50 border-emerald-500/50 text-emerald-400'
                  }`}>
                    {selectedTransaction.dealStatus}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {selectedTransaction.submarket}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-white mt-1 font-display">
                  {selectedTransaction.address}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">
                  {selectedTransaction.description}
                </p>
              </div>

              {/* Financial snapshot */}
              <div className="flex items-center gap-4 bg-slate-950/60 border border-white/5 px-4 py-2 rounded-lg font-mono text-xs backdrop-blur-sm">
                <div>
                  <div className="text-[9px] text-slate-500">PROPERTY VALUE</div>
                  <div className="text-white font-bold">${(selectedTransaction.propertyValue / 1000000).toFixed(1)}M</div>
                </div>
                <div className="border-l border-white/10 h-6" />
                <div>
                  <div className="text-[9px] text-slate-500">CAP RATE</div>
                  <div className="text-amber-400 font-bold">{(selectedTransaction.capRate * 100).toFixed(2)}%</div>
                </div>
                <div className="border-l border-white/10 h-6" />
                <div>
                  <div className="text-[9px] text-slate-500">SF</div>
                  <div className="text-white font-bold">{selectedTransaction.squareFeet.toLocaleString()}</div>
                </div>
              </div>
            </div>

            {/* Quick Actions inside map */}
            <div className="flex justify-between items-center mt-3 pt-3 border-t border-white/10">
              <button
                onClick={() => onSelectTransaction(selectedTransaction)}
                className="text-xs text-amber-500 hover:text-amber-400 flex items-center gap-1 transition-colors font-medium cursor-pointer"
              >
                <span>View Full Details →</span>
              </button>
              <div className="flex gap-2">
                <button
                  onClick={() => onSetTargetTransaction(selectedTransaction)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    targetTransaction?.id === selectedTransaction.id
                      ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-md shadow-amber-900/30'
                      : 'glass-button text-slate-200'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {targetTransaction?.id === selectedTransaction.id ? 'Outreach Target Selected' : 'Set as Outreach Target'}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
