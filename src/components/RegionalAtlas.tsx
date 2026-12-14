import React, { useMemo, useState } from 'react';
import { Globe2 } from 'lucide-react';
import { SimulationSummary, TIPPING_BIOMES, TippingBiome } from '../data/climateModel';

interface RegionalAtlasProps {
  simulation: SimulationSummary;
  selectedYear: number;
}

function getBiomeMetrics(biome: TippingBiome, globalTempC: number) {
  const regionalTemp = +(globalTempC * biome.amplificationFactor).toFixed(2);
  let state: 'stable' | 'stressed' | 'tipping' = 'stable';
  let glyph = '●';
  let label = 'Stable';
  let textClass = 'text-emerald-700';
  let pinColor = '#059669';

  if (globalTempC >= biome.criticalThresholdC) {
    state = 'tipping';
    glyph = '✖';
    label = 'Tipping Risk';
    textClass = 'text-rose-700';
    pinColor = '#DC2626';
  } else if (globalTempC >= biome.tippingThresholdC) {
    state = 'stressed';
    glyph = '▲';
    label = 'Stressed';
    textClass = 'text-amber-700';
    pinColor = '#D97706';
  }

  // Integrity 0-100%
  const span = Math.max(0.4, biome.criticalThresholdC - 1.0);
  const progress = Math.max(0, (globalTempC - 1.0) / span);
  const integrity = Math.round(Math.max(14, Math.min(96, 94 - progress * 68)));

  return { regionalTemp, state, glyph, label, textClass, pinColor, integrity };
}

const BiomeSvgDiagram: React.FC<{ visualType: TippingBiome['visualType']; integrity: number }> = ({
  visualType,
  integrity,
}) => {
  if (visualType === 'ocean') {
    return (
      <svg
        viewBox="0 0 400 180"
        className="w-full h-full bg-slate-900"
        role="img"
        aria-label="Schematic of Atlantic Meridional Overturning Circulation flow"
      >
        <defs>
          <linearGradient id="amocWarm" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#EF4444" />
          </linearGradient>
        </defs>
        <rect width="400" height="180" fill="#0F172A" />
        {[45, 90, 135].map((y) => (
          <line key={y} x1="0" x2="400" y1={y} y2={y} stroke="#1E293B" strokeWidth="1" />
        ))}
        {/* Surface warm current */}
        <path
          d="M 40 50 C 140 42, 230 42, 330 58"
          fill="none"
          stroke="url(#amocWarm)"
          strokeWidth={Math.max(2, (integrity / 100) * 5)}
          strokeLinecap="round"
        />
        <polygon points="330,52 344,58 330,64" fill="#EF4444" />
        {/* Deep cold return current */}
        <path
          d="M 335 72 C 350 110, 320 132, 240 135 L 55 135"
          fill="none"
          stroke="#0284C7"
          strokeWidth={Math.max(2, (integrity / 100) * 5)}
          strokeDasharray="8 5"
          strokeLinecap="round"
        />
        <polygon points="55,129 41,135 55,141" fill="#0284C7" />
        <text x="24" y="28" className="fill-slate-300 text-[10px] font-mono">
          AMOC THERMOHALINE TRANSPORT · STRENGTH {integrity}%
        </text>
        <text x="24" y="164" className="fill-sky-400 text-[10px] font-mono">
          DEEP COLD RETURN (NADW)
        </text>
        <text x="245" y="36" className="fill-amber-400 text-[10px] font-mono">
          SURFACE WARM FLOW
        </text>
      </svg>
    );
  }

  if (visualType === 'coral') {
    return (
      <svg
        viewBox="0 0 400 180"
        className="w-full h-full bg-slate-900"
        role="img"
        aria-label="Marine heatwave and carbonate saturation profile"
      >
        <rect width="400" height="180" fill="#0B1324" />
        {[40, 80, 120, 160].map((y) => (
          <line key={y} x1="0" x2="400" y1={y} y2={y} stroke="#1E293B" strokeWidth="1" />
        ))}
        <path
          d="M 20 120 Q 95 75, 170 96 T 320 65 L 380 58"
          fill="none"
          stroke="#06B6D4"
          strokeWidth="2.5"
        />
        <path
          d="M 20 140 Q 110 132, 200 108 T 380 86"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="2"
          strokeDasharray="5 4"
        />
        <text x="24" y="26" className="fill-slate-300 text-[10px] font-mono">
          REEF ARAGONITE &amp; THERMAL STRESS PROFILE
        </text>
        <text x="24" y="164" className="fill-cyan-400 text-[10px] font-mono">
          CALCIFICATION INDEX: {integrity}%
        </text>
      </svg>
    );
  }

  // Glacier / Himalayan snowpack elevation cross-section
  return (
    <svg
      viewBox="0 0 400 180"
      className="w-full h-full bg-slate-900"
      role="img"
      aria-label="High-mountain glacier mass balance elevation profile"
    >
      <rect width="400" height="180" fill="#0F172A" />
      <polygon points="0,180 85,78 175,118 270,46 365,112 400,98 400,180" fill="#1E293B" />
      <polygon
        points={`212,86 270,46 328,86 298,92 270,76 240,94`}
        fill="#E0F2FE"
        opacity={Math.max(0.25, integrity / 100)}
      />
      <polygon
        points={`48,108 85,78 122,102 95,108 72,98`}
        fill="#BAE6FD"
        opacity={Math.max(0.25, integrity / 100)}
      />
      <line x1="0" x2="400" y1="92" y2="92" stroke="#38BDF8" strokeDasharray="4 4" strokeWidth="1" />
      <text x="24" y="26" className="fill-slate-300 text-[10px] font-mono">
        ELEVATION FREEZING LINE · GLACIAL RETENTION {integrity}%
      </text>
      <text x="24" y="84" className="fill-sky-300 text-[10px] font-mono">
        0°C ISOTHERM
      </text>
    </svg>
  );
};

export const RegionalAtlas: React.FC<RegionalAtlasProps> = ({ simulation, selectedYear }) => {
  const [selectedBiomeId, setSelectedBiomeId] = useState<string>(TIPPING_BIOMES[0].id);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const activePoint = useMemo(() => {
    return (
      simulation.series.find((p) => p.year === selectedYear) ??
      simulation.series[simulation.series.length - 1]
    );
  }, [simulation.series, selectedYear]);

  const selectedBiome = useMemo(
    () => TIPPING_BIOMES.find((b) => b.id === selectedBiomeId) ?? TIPPING_BIOMES[0],
    [selectedBiomeId]
  );

  const selectedMetrics = useMemo(
    () => getBiomeMetrics(selectedBiome, activePoint.tempAnomaly),
    [selectedBiome, activePoint.tempAnomaly]
  );

  return (
    <section id="atlas" className="py-12 lg:py-16 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-mono text-slate-500 mb-2">
              02. Regional Tipping Point Atlas
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 [text-wrap:balance]">
              Earth System Vulnerabilities in {selectedYear}
            </h2>
          </div>

          <div className="text-xs font-mono tabular-nums text-slate-600">
            Evaluated at <strong className="text-slate-900">+{activePoint.tempAnomaly.toFixed(2)} °C</strong> global anomaly
          </div>
        </div>

        {/* Accessible Quick-Select Biome Strip */}
        <div className="flex flex-wrap items-center gap-1.5 mb-6">
          {TIPPING_BIOMES.map((biome) => {
            const metrics = getBiomeMetrics(biome, activePoint.tempAnomaly);
            const active = biome.id === selectedBiome.id;
            return (
              <button
                key={biome.id}
                type="button"
                onClick={() => setSelectedBiomeId(biome.id)}
                className={`px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-100'
                }`}
              >
                <span className={active ? 'text-white' : metrics.textClass} aria-hidden="true">
                  {metrics.glyph}
                </span>{' '}
                {biome.name}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Interactive World Coordinate Graticule Map */}
          <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-mono text-slate-500 mb-3">
              <span>Equirectangular Planetary Projection</span>
              <span>Click any biome marker to inspect</span>
            </div>

            <div className="relative w-full overflow-hidden rounded-md border border-slate-200 bg-slate-100">
              <svg
                viewBox="0 0 1000 500"
                className="w-full h-auto block"
                role="img"
                aria-label="Interactive world map showing six critical climate tipping systems"
              >
                {/* Ocean Field */}
                <rect width="1000" height="500" fill="#F1F5F9" />

                {/* Latitude / Longitude Graticule */}
                {[83, 166, 250, 333, 416].map((y) => (
                  <line
                    key={`lat-${y}`}
                    x1={0}
                    x2={1000}
                    y1={y}
                    y2={y}
                    stroke={y === 250 ? '#CBD5E1' : '#E2E8F0'}
                    strokeWidth={y === 250 ? 1.2 : 1}
                    strokeDasharray={y === 250 ? '6 4' : undefined}
                  />
                ))}
                {[166, 333, 500, 666, 833].map((x) => (
                  <line
                    key={`lon-${x}`}
                    x1={x}
                    x2={x}
                    y1={0}
                    y2={500}
                    stroke="#E2E8F0"
                    strokeWidth={1}
                  />
                ))}

                {/* Clean Vector Continent Silhouettes */}
                <g fill="#CBD5E1" stroke="#94A3B8" strokeWidth="1">
                  {/* North America */}
                  <path d="M 110 85 L 255 68 L 288 105 L 260 155 L 222 195 L 210 228 L 185 215 L 155 182 L 118 145 L 92 115 Z" />
                  {/* Greenland */}
                  <path d="M 332 36 L 408 32 L 418 76 L 372 102 L 336 72 Z" />
                  {/* South America */}
                  <path d="M 248 242 L 315 245 L 365 288 L 348 352 L 302 422 L 272 442 L 264 380 L 245 312 Z" />
                  {/* Europe */}
                  <path d="M 455 82 L 545 72 L 575 112 L 548 154 L 485 162 L 452 136 Z" />
                  {/* Africa */}
                  <path d="M 458 178 L 548 175 L 598 228 L 582 308 L 535 375 L 495 362 L 482 292 L 442 235 Z" />
                  {/* Asia */}
                  <path d="M 555 68 L 785 64 L 882 102 L 845 178 L 792 224 L 725 232 L 668 205 L 608 212 L 568 168 L 548 122 Z" />
                  {/* Indonesia / Maritime Continent */}
                  <path d="M 745 258 L 818 256 L 832 276 L 758 278 Z" />
                  {/* Australia */}
                  <path d="M 772 308 L 865 302 L 888 356 L 842 392 L 775 378 L 758 340 Z" />
                  {/* Antarctica Margin */}
                  <path d="M 120 468 L 880 468 L 910 495 L 90 495 Z" />
                </g>

                {/* Interactive Tipping System Pins */}
                {TIPPING_BIOMES.map((biome) => {
                  const m = getBiomeMetrics(biome, activePoint.tempAnomaly);
                  const isSelected = biome.id === selectedBiome.id;
                  return (
                    <g
                      key={biome.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedBiomeId(biome.id)}
                    >
                      {isSelected && (
                        <circle
                          cx={biome.mapX}
                          cy={biome.mapY}
                          r={18}
                          fill="none"
                          stroke="#0F172A"
                          strokeWidth={1.75}
                        />
                      )}
                      <circle
                        cx={biome.mapX}
                        cy={biome.mapY}
                        r={isSelected ? 10 : 8}
                        fill={m.pinColor}
                        stroke="#FFFFFF"
                        strokeWidth={2}
                      />
                      <text
                        x={biome.mapX}
                        y={biome.mapY - 15}
                        textAnchor="middle"
                        className="fill-slate-800 text-[11px] font-mono font-semibold pointer-events-none"
                      >
                        {biome.name.split(' ')[0]}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Map Legend */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
              <div className="flex flex-wrap items-center gap-5">
                <span className="font-medium text-emerald-700">● Stable (&lt; Threshold)</span>
                <span className="font-medium text-amber-700">▲ Stressed (Threshold Crossed)</span>
                <span className="font-medium text-rose-700">✖ Tipping Risk (Critical)</span>
              </div>
              <span className="font-mono text-[11px] text-slate-500">
                Scrub timeline in Console to preview 2025–2100 shifts
              </span>
            </div>
          </div>

          {/* Selected Biome Dossier Column */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col justify-between">
            <div>
              {/* Visual Banner: Documentary Photo or Custom Scientific Diagram */}
              <div className="relative h-48 bg-slate-900 overflow-hidden border-b border-slate-200">
                {selectedBiome.imagePath && !failedImages[selectedBiome.id] ? (
                  <img
                    src={selectedBiome.imagePath}
                    alt={`${selectedBiome.name} field environment`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [selectedBiome.id]: true }))
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <BiomeSvgDiagram
                    visualType={selectedBiome.visualType}
                    integrity={selectedMetrics.integrity}
                  />
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent pointer-events-none" />
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 text-white">
                  <div>
                    <p className="text-[11px] font-mono text-slate-300">
                      {selectedBiome.regionLabel} · {selectedBiome.coordinates}
                    </p>
                    <h3 className="font-display text-lg font-bold leading-snug">
                      {selectedBiome.name}
                    </h3>
                  </div>
                </div>
              </div>

              {/* Biome Quantitative Telemetry */}
              <div className="p-6 space-y-5">
                <div className="grid grid-cols-3 gap-3 pb-4 border-b border-slate-200">
                  <div>
                    <p className="text-[11px] font-mono text-slate-500">System State</p>
                    <p className={`text-sm font-semibold mt-1 ${selectedMetrics.textClass}`}>
                      {selectedMetrics.glyph} {selectedMetrics.label}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-mono text-slate-500">Local Anomaly</p>
                    <p className="font-mono text-base font-bold tabular-nums text-slate-900 mt-0.5">
                      +{selectedMetrics.regionalTemp.toFixed(2)} °C
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-mono text-slate-500">Tipping Point</p>
                    <p className="font-mono text-base font-bold tabular-nums text-slate-900 mt-0.5">
                      +{selectedBiome.tippingThresholdC.toFixed(1)} °C
                    </p>
                  </div>
                </div>

                <div>
                  <div className="flex items-baseline justify-between text-xs mb-1.5">
                    <span className="font-medium text-slate-700">Estimated Biome Integrity</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900">
                      {selectedMetrics.integrity}%
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-150 ${
                        selectedMetrics.state === 'stable'
                          ? 'bg-emerald-600'
                          : selectedMetrics.state === 'stressed'
                          ? 'bg-amber-600'
                          : 'bg-rose-600'
                      }`}
                      style={{ width: `${selectedMetrics.integrity}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-3 text-sm leading-relaxed text-slate-600">
                  <div>
                    <p className="text-xs font-mono text-slate-500 mb-1">Feedback Mechanism</p>
                    <p>{selectedBiome.feedbackMechanism}</p>
                  </div>
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md">
                    <p className="text-xs font-mono text-slate-700 font-medium mb-1">
                      Policy Leverage Insight
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {selectedBiome.policyLeverage}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs font-mono text-slate-500">
              <span>Amplification: {selectedBiome.amplificationFactor}x global</span>
              <span className="inline-flex items-center gap-1.5">
                <Globe2 className="w-3.5 h-3.5" aria-hidden="true" />
                Critical: +{selectedBiome.criticalThresholdC.toFixed(1)} °C
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
