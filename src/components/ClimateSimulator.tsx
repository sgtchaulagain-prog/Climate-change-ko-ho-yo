import React, { useMemo, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import {
  getWarmingStatus,
  PRESET_SCENARIOS,
  SimParams,
  SimulationSummary,
  YearDataPoint,
} from '../data/climateModel';

interface ClimateSimulatorProps {
  params: SimParams;
  activePresetId: string;
  selectedYear: number;
  isPlaying: boolean;
  civicBoostEnabled: boolean;
  civicAnnualTonnes: number;
  simulation: SimulationSummary;
  onSelectPreset: (presetId: string) => void;
  onChangeParam: (key: keyof SimParams, value: number) => void;
  onSelectYear: (year: number) => void;
  onTogglePlay: () => void;
  onReset: () => void;
  onToggleCivicBoost: () => void;
}

type ChartMode = 'temperature' | 'emissions' | 'radar';

export const ClimateSimulator: React.FC<ClimateSimulatorProps> = ({
  params,
  activePresetId,
  selectedYear,
  isPlaying,
  civicBoostEnabled,
  civicAnnualTonnes,
  simulation,
  onSelectPreset,
  onChangeParam,
  onSelectYear,
  onTogglePlay,
  onReset,
  onToggleCivicBoost,
}) => {
  const [chartMode, setChartMode] = useState<ChartMode>('temperature');
  const [hoverYear, setHoverYear] = useState<number | null>(null);

  const inspectedYear = hoverYear ?? selectedYear;
  const inspectedPoint: YearDataPoint = useMemo(() => {
    return (
      simulation.series.find((p) => p.year === inspectedYear) ??
      simulation.series[simulation.series.length - 1]
    );
  }, [simulation.series, inspectedYear]);

  const selectedYearPoint: YearDataPoint = useMemo(() => {
    return (
      simulation.series.find((p) => p.year === selectedYear) ??
      simulation.series[simulation.series.length - 1]
    );
  }, [simulation.series, selectedYear]);

  const peakStatus = getWarmingStatus(simulation.peakTemp);

  // SVG Chart geometry constants
  const W = 760;
  const H = 370;
  const PAD = { top: 28, right: 24, bottom: 38, left: 54 };
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  const xForYear = (year: number) => PAD.left + ((year - 1980) / (2100 - 1980)) * plotW;

  // Temperature scale: 0°C to 3.8°C
  const tempMin = 0.0;
  const tempMax = 3.8;
  const yForTemp = (temp: number) =>
    PAD.top + plotH - ((Math.min(tempMax, Math.max(tempMin, temp)) - tempMin) / (tempMax - tempMin)) * plotH;

  // Emissions scale: -15 Gt to +45 Gt
  const emitMin = -15;
  const emitMax = 45;
  const yForEmit = (gt: number) =>
    PAD.top + plotH - ((Math.min(emitMax, Math.max(emitMin, gt)) - emitMin) / (emitMax - emitMin)) * plotH;

  // CO2 ppm scale: 320 to 680 ppm
  const ppmMin = 320;
  const ppmMax = 680;
  const yForPpm = (ppm: number) =>
    PAD.top + plotH - ((Math.min(ppmMax, Math.max(ppmMin, ppm)) - ppmMin) / (ppmMax - ppmMin)) * plotH;

  const historicalPts = simulation.series.filter((d) => d.year <= 2025);
  const projectedPts = simulation.series.filter((d) => d.year >= 2025);

  const buildPath = (pts: YearDataPoint[], yAccessor: (p: YearDataPoint) => number) => {
    return pts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'}${xForYear(p.year).toFixed(1)},${yAccessor(p).toFixed(1)}`)
      .join(' ');
  };

  const uncertaintyAreaPath = useMemo(() => {
    if (projectedPts.length === 0) return '';
    const upper = projectedPts
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${xForYear(p.year).toFixed(1)},${yForTemp(p.tempHigh).toFixed(1)}`)
      .join(' ');
    const lower = [...projectedPts]
      .reverse()
      .map((p) => `L${xForYear(p.year).toFixed(1)},${yForTemp(p.tempLow).toFixed(1)}`)
      .join(' ');
    return `${upper} ${lower} Z`;
  }, [projectedPts]);

  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    const clampedX = Math.max(PAD.left, Math.min(W - PAD.right, relX));
    const yr = Math.round(1980 + ((clampedX - PAD.left) / plotW) * (2100 - 1980));
    setHoverYear(yr);
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    const clampedX = Math.max(PAD.left, Math.min(W - PAD.right, relX));
    const yr = Math.round(1980 + ((clampedX - PAD.left) / plotW) * (2100 - 1980));
    if (yr >= 2025 && yr <= 2100) {
      onSelectYear(yr);
    }
  };

  const yearTicks = [1980, 2000, 2025, 2040, 2060, 2080, 2100];

  // Radar geometry
  const radarCX = 200;
  const radarCY = 175;
  const radarR = 115;

  const radarPolygonPoints = useMemo(() => {
    const n = simulation.radarAxes.length;
    return simulation.radarAxes
      .map((axis, i) => {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n;
        const r = (axis.score / 100) * radarR;
        return `${(radarCX + Math.cos(angle) * r).toFixed(1)},${(radarCY + Math.sin(angle) * r).toFixed(1)}`;
      })
      .join(' ');
  }, [simulation.radarAxes]);

  return (
    <section id="simulator" className="py-12 lg:py-16 bg-slate-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading & Scenario Preset Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs font-mono text-slate-500 mb-2">
              01. Planetary Trajectory Console
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 [text-wrap:balance]">
              Policy &amp; Emissions Simulation (1980–2100)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Segmented Scenario Presets */}
            <div
              role="group"
              aria-label="Climate scenario presets"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg border border-slate-200"
            >
              {PRESET_SCENARIOS.map((preset) => {
                const active = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectPreset(preset.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {preset.shortLabel}
                  </button>
                );
              })}
            </div>

            {/* Optional Civic Boost Toggle connected to Solutions Ledger */}
            <button
              type="button"
              onClick={onToggleCivicBoost}
              aria-pressed={civicBoostEnabled}
              className={`px-3 py-2 text-xs font-medium rounded-md border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                civicBoostEnabled
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
              }`}
            >
              {civicBoostEnabled
                ? `Civic Boost Active (${civicAnnualTonnes.toFixed(1)} tCO₂e)`
                : 'Apply Civic Ledger Boost'}
            </button>
          </div>
        </div>

        {/* Asymmetric Split Console */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Control & Parameter Column */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-200">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Mitigation Levers
                </h3>
                <button
                  type="button"
                  onClick={onReset}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap shrink-0 py-1 px-2 rounded hover:bg-slate-100 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="space-y-5">
                {/* Slider 1: Renewable Grid Share */}
                <div>
                  <div className="flex items-baseline justify-between mb-1.5">
                    <label htmlFor="slider-renewables" className="text-sm font-medium text-slate-800">
                      Renewable Grid Share
                    </label>
                    <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                      {params.renewableShare}%
                    </span>
                  </div>
                  <input
                    id="slider-renewables"
                    type="range"
                    min={20}
                    max={100}
                    step={1}
                    value={params.renewableShare}
                    onChange={(e) => onChangeParam('renewableShare', Number(e.target.value))}
                    className="climate-slider"
                  />
                  <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                    <span>20%</span>
                    <span>60%</span>
                    <span>100%</span>
                  </div>
                </div>

                {/* Slider 2: Coal & Fossil Phase-Out Year */}
                <div>
                  <div className="flex items-baseline justify-between mb-1.5">
                    <label htmlFor="slider-phaseout" className="text-sm font-medium text-slate-800">
                      Coal &amp; Fossil Phase-Out
                    </label>
                    <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                      {params.coalPhaseOutYear}
                    </span>
                  </div>
                  <input
                    id="slider-phaseout"
                    type="range"
                    min={2028}
                    max={2075}
                    step={1}
                    value={params.coalPhaseOutYear}
                    onChange={(e) => onChangeParam('coalPhaseOutYear', Number(e.target.value))}
                    className="climate-slider"
                  />
                  <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                    <span>2028 (Urgent)</span>
                    <span>2050</span>
                    <span>2075</span>
                  </div>
                </div>

                {/* Slider 3: Reforestation & Land Sink */}
                <div>
                  <div className="flex items-baseline justify-between mb-1.5">
                    <label htmlFor="slider-reforest" className="text-sm font-medium text-slate-800">
                      Reforestation &amp; Land Sink
                    </label>
                    <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                      {params.reforestationMha} <span className="text-xs font-normal text-slate-500">M ha</span>
                    </span>
                  </div>
                  <input
                    id="slider-reforest"
                    type="range"
                    min={0}
                    max={1200}
                    step={20}
                    value={params.reforestationMha}
                    onChange={(e) => onChangeParam('reforestationMha', Number(e.target.value))}
                    className="climate-slider"
                  />
                  <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                    <span>0 M ha</span>
                    <span>600 M ha</span>
                    <span>1,200 M ha</span>
                  </div>
                </div>

                {/* Slider 4: Methane Abatement */}
                <div>
                  <div className="flex items-baseline justify-between mb-1.5">
                    <label htmlFor="slider-methane" className="text-sm font-medium text-slate-800">
                      Methane &amp; Non-CO₂ Cuts
                    </label>
                    <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                      {params.methaneAbatement}%
                    </span>
                  </div>
                  <input
                    id="slider-methane"
                    type="range"
                    min={0}
                    max={85}
                    step={1}
                    value={params.methaneAbatement}
                    onChange={(e) => onChangeParam('methaneAbatement', Number(e.target.value))}
                    className="climate-slider"
                  />
                  <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                    <span>0%</span>
                    <span>45%</span>
                    <span>85%</span>
                  </div>
                </div>

                {/* Slider 5: Direct Carbon Removal */}
                <div>
                  <div className="flex items-baseline justify-between mb-1.5">
                    <label htmlFor="slider-cdr" className="text-sm font-medium text-slate-800">
                      Carbon Dioxide Removal
                    </label>
                    <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                      {params.carbonRemovalGt.toFixed(1)} <span className="text-xs font-normal text-slate-500">Gt/yr</span>
                    </span>
                  </div>
                  <input
                    id="slider-cdr"
                    type="range"
                    min={0}
                    max={12}
                    step={0.2}
                    value={params.carbonRemovalGt}
                    onChange={(e) => onChangeParam('carbonRemovalGt', Number(e.target.value))}
                    className="climate-slider"
                  />
                  <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
                    <span>0 Gt</span>
                    <span>6.0 Gt</span>
                    <span>12.0 Gt</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Year Scrubber & Playback Controls */}
            <div className="mt-6 pt-5 border-t border-slate-200">
              <div className="flex items-center justify-between gap-3 mb-2">
                <span className="text-xs font-medium text-slate-700">
                  Timeline Probe Year
                </span>
                <span className="font-mono text-sm font-semibold tabular-nums text-sky-700">
                  {selectedYear}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onTogglePlay}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-sky-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  aria-label={isPlaying ? 'Pause simulation playback' : 'Play simulation playback'}
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Play</span>
                    </>
                  )}
                </button>
                <input
                  aria-label="Scrub projection year from 2025 to 2100"
                  type="range"
                  min={2025}
                  max={2100}
                  step={1}
                  value={selectedYear}
                  onChange={(e) => onSelectYear(Number(e.target.value))}
                  className="climate-slider flex-1"
                />
              </div>
            </div>
          </div>

          {/* Main Viewport / Scientific Stage */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
            {/* Viewport Top HUD */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div
                role="tablist"
                aria-label="Simulation chart views"
                className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 self-start"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={chartMode === 'temperature'}
                  onClick={() => setChartMode('temperature')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    chartMode === 'temperature'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Temperature Curve
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={chartMode === 'emissions'}
                  onClick={() => setChartMode('emissions')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    chartMode === 'emissions'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  CO₂ &amp; Net Flux
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={chartMode === 'radar'}
                  onClick={() => setChartMode('radar')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    chartMode === 'radar'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Planetary Radar
                </button>
              </div>

              {/* Compact Monospace Crosshair Readout */}
              <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums text-slate-600">
                <span>
                  YR <strong className="text-slate-900">{inspectedPoint.year}</strong>
                </span>
                <span>
                  ΔT <strong className="text-slate-900">+{inspectedPoint.tempAnomaly.toFixed(2)}°C</strong>
                </span>
                <span>
                  CO₂ <strong className="text-slate-900">{inspectedPoint.co2Ppm.toFixed(1)} ppm</strong>
                </span>
                <span>
                  SLR <strong className="text-slate-900">+{inspectedPoint.seaLevelCm.toFixed(1)} cm</strong>
                </span>
              </div>
            </div>

            {/* Chart Canvas */}
            <div className="my-4 flex-1 flex items-center justify-center">
              {chartMode === 'temperature' && (
                <div className="w-full">
                  <svg
                    viewBox={`0 0 ${W} ${H}`}
                    className="w-full h-auto cursor-crosshair select-none"
                    onMouseMove={handleSvgMouseMove}
                    onMouseLeave={() => setHoverYear(null)}
                    onClick={handleSvgClick}
                    role="img"
                    aria-label="Global mean temperature anomaly trajectory from 1980 to 2100"
                  >
                    {/* Horizontal Grid Lines */}
                    {[0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5].map((t) => {
                      const y = yForTemp(t);
                      const isParis = t === 1.5;
                      const isDanger = t === 2.0;
                      return (
                        <g key={t}>
                          <line
                            x1={PAD.left}
                            x2={W - PAD.right}
                            y1={y}
                            y2={y}
                            stroke={isParis ? '#059669' : isDanger ? '#DC2626' : '#E2E8F0'}
                            strokeWidth={isParis || isDanger ? 1.25 : 1}
                            strokeDasharray={isParis || isDanger ? '5 4' : undefined}
                          />
                          <text
                            x={PAD.left - 10}
                            y={y + 4}
                            textAnchor="end"
                            className="fill-slate-500 text-[11px] font-mono"
                          >
                            +{t.toFixed(1)}°
                          </text>
                          {isParis && (
                            <text
                              x={PAD.left + 8}
                              y={y - 6}
                              className="fill-emerald-700 text-[10px] font-mono font-medium"
                            >
                              1.5°C Paris Limit
                            </text>
                          )}
                          {isDanger && (
                            <text
                              x={PAD.left + 8}
                              y={y - 6}
                              className="fill-rose-700 text-[10px] font-mono font-medium"
                            >
                              2.0°C High-Risk Threshold
                            </text>
                          )}
                        </g>
                      );
                    })}

                    {/* Year Grid & Labels */}
                    {yearTicks.map((yr) => {
                      const x = xForYear(yr);
                      return (
                        <g key={yr}>
                          <line
                            x1={x}
                            x2={x}
                            y1={PAD.top}
                            y2={H - PAD.bottom}
                            stroke={yr === 2025 ? '#94A3B8' : '#F1F5F9'}
                            strokeWidth={1}
                            strokeDasharray={yr === 2025 ? '3 3' : undefined}
                          />
                          <text
                            x={x}
                            y={H - 12}
                            textAnchor="middle"
                            className="fill-slate-500 text-[11px] font-mono"
                          >
                            {yr}
                          </text>
                        </g>
                      );
                    })}

                    {/* Uncertainty Cone */}
                    <path d={uncertaintyAreaPath} fill={peakStatus.strokeColor} fillOpacity={0.12} />

                    {/* Historical Curve (1980-2025) */}
                    <path
                      d={buildPath(historicalPts, (p) => yForTemp(p.tempAnomaly))}
                      fill="none"
                      stroke="#0F172A"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                    />

                    {/* Projected Trajectory Curve (2025-2100) */}
                    <path
                      d={buildPath(projectedPts, (p) => yForTemp(p.tempAnomaly))}
                      fill="none"
                      stroke={peakStatus.strokeColor}
                      strokeWidth={2.75}
                      strokeLinecap="round"
                    />

                    {/* Timeline Selected Year Vertical Line */}
                    <line
                      x1={xForYear(selectedYear)}
                      x2={xForYear(selectedYear)}
                      y1={PAD.top}
                      y2={H - PAD.bottom}
                      stroke="#0284C7"
                      strokeWidth={1.5}
                      strokeDasharray="2 2"
                    />
                    <circle
                      cx={xForYear(selectedYear)}
                      cy={yForTemp(selectedYearPoint.tempAnomaly)}
                      r={5}
                      fill="#0284C7"
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    />

                    {/* Hover Crosshair Probe */}
                    {hoverYear !== null && (
                      <g>
                        <line
                          x1={xForYear(hoverYear)}
                          x2={xForYear(hoverYear)}
                          y1={PAD.top}
                          y2={H - PAD.bottom}
                          stroke="#475569"
                          strokeWidth={1}
                        />
                        <circle
                          cx={xForYear(hoverYear)}
                          cy={yForTemp(inspectedPoint.tempAnomaly)}
                          r={4.5}
                          fill="#0F172A"
                          stroke="#FFFFFF"
                          strokeWidth={1.5}
                        />
                      </g>
                    )}
                  </svg>

                  <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 pt-2">
                    <div className="flex items-center gap-5">
                      <span className="inline-flex items-center gap-2">
                        <span className="w-4 h-0.5 bg-slate-900 inline-block" />
                        Observed (1980–2025)
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="w-4 h-0.5 inline-block"
                          style={{ backgroundColor: peakStatus.strokeColor }}
                        />
                        Projected Median &amp; 17–83% Band
                      </span>
                    </div>
                    <span className="font-mono text-[11px]">
                      Click chart to lock probe year
                    </span>
                  </div>
                </div>
              )}

              {chartMode === 'emissions' && (
                <div className="w-full">
                  <svg
                    viewBox={`0 0 ${W} ${H}`}
                    className="w-full h-auto cursor-crosshair select-none"
                    onMouseMove={handleSvgMouseMove}
                    onMouseLeave={() => setHoverYear(null)}
                    onClick={handleSvgClick}
                    role="img"
                    aria-label="Annual net CO2 emissions and atmospheric concentration from 1980 to 2100"
                  >
                    {/* Emissions Y-axis grid */}
                    {[-10, 0, 10, 20, 30, 40].map((gt) => {
                      const y = yForEmit(gt);
                      return (
                        <g key={gt}>
                          <line
                            x1={PAD.left}
                            x2={W - PAD.right}
                            y1={y}
                            y2={y}
                            stroke={gt === 0 ? '#0F172A' : '#E2E8F0'}
                            strokeWidth={gt === 0 ? 1.25 : 1}
                            strokeDasharray={gt === 0 ? '4 4' : undefined}
                          />
                          <text
                            x={PAD.left - 10}
                            y={y + 4}
                            textAnchor="end"
                            className="fill-slate-500 text-[11px] font-mono"
                          >
                            {gt} Gt
                          </text>
                          {gt === 0 && (
                            <text
                              x={PAD.left + 8}
                              y={y - 6}
                              className="fill-slate-700 text-[10px] font-mono font-medium"
                            >
                              Net-Zero CO₂ Line
                            </text>
                          )}
                        </g>
                      );
                    })}

                    {yearTicks.map((yr) => (
                      <text
                        key={yr}
                        x={xForYear(yr)}
                        y={H - 12}
                        textAnchor="middle"
                        className="fill-slate-500 text-[11px] font-mono"
                      >
                        {yr}
                      </text>
                    ))}

                    {/* Net Emissions Path */}
                    <path
                      d={buildPath(simulation.series, (p) => yForEmit(p.netEmissionsGt))}
                      fill="none"
                      stroke="#0284C7"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                    />

                    {/* Atmospheric CO2 Concentration Dashed Curve */}
                    <path
                      d={buildPath(simulation.series, (p) => yForPpm(p.co2Ppm))}
                      fill="none"
                      stroke="#D97706"
                      strokeWidth={2}
                      strokeDasharray="6 4"
                      strokeLinecap="round"
                    />

                    {/* Inspected Marker */}
                    <line
                      x1={xForYear(inspectedPoint.year)}
                      x2={xForYear(inspectedPoint.year)}
                      y1={PAD.top}
                      y2={H - PAD.bottom}
                      stroke="#475569"
                      strokeWidth={1}
                    />
                    <circle
                      cx={xForYear(inspectedPoint.year)}
                      cy={yForEmit(inspectedPoint.netEmissionsGt)}
                      r={4.5}
                      fill="#0284C7"
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                    <circle
                      cx={xForYear(inspectedPoint.year)}
                      cy={yForPpm(inspectedPoint.co2Ppm)}
                      r={4.5}
                      fill="#D97706"
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                  </svg>

                  <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 pt-2">
                    <div className="flex items-center gap-5">
                      <span className="inline-flex items-center gap-2">
                        <span className="w-4 h-0.5 bg-sky-600 inline-block" />
                        Net CO₂ Flux ({inspectedPoint.netEmissionsGt.toFixed(1)} Gt/yr)
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <span className="w-4 h-0.5 border-t-2 border-dashed border-amber-600 inline-block" />
                        Atmospheric CO₂ ({inspectedPoint.co2Ppm.toFixed(1)} ppm)
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-700">
                      {simulation.netZeroYear
                        ? `Net-Zero Reached: ${simulation.netZeroYear}`
                        : 'Net-Zero Not Reached by 2100'}
                    </span>
                  </div>
                </div>
              )}

              {chartMode === 'radar' && (
                <div className="w-full grid grid-cols-1 md:grid-cols-12 gap-6 items-center py-2">
                  <div className="md:col-span-6 flex justify-center">
                    <svg
                      viewBox="0 0 400 350"
                      className="w-full max-w-[340px] h-auto"
                      role="img"
                      aria-label="Six-axis planetary stability radar chart"
                    >
                      {/* Concentric Rings */}
                      {[25, 50, 75, 100].map((pct) => {
                        const r = (pct / 100) * radarR;
                        const pts = simulation.radarAxes
                          .map((_, i) => {
                            const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 6;
                            return `${(radarCX + Math.cos(angle) * r).toFixed(1)},${(
                              radarCY +
                              Math.sin(angle) * r
                            ).toFixed(1)}`;
                          })
                          .join(' ');
                        return (
                          <polygon
                            key={pct}
                            points={pts}
                            fill="none"
                            stroke="#CBD5E1"
                            strokeWidth={1}
                          />
                        );
                      })}

                      {/* Radial Axes & Vertex Labels */}
                      {simulation.radarAxes.map((axis, i) => {
                        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 6;
                        const x2 = radarCX + Math.cos(angle) * radarR;
                        const y2 = radarCY + Math.sin(angle) * radarR;
                        const lx = radarCX + Math.cos(angle) * (radarR + 24);
                        const ly = radarCY + Math.sin(angle) * (radarR + 18);
                        return (
                          <g key={axis.label}>
                            <line
                              x1={radarCX}
                              y1={radarCY}
                              x2={x2}
                              y2={y2}
                              stroke="#E2E8F0"
                              strokeWidth={1}
                            />
                            <text
                              x={lx}
                              y={ly + 4}
                              textAnchor="middle"
                              className="fill-slate-700 text-[11px] font-mono font-medium"
                            >
                              {axis.label}
                            </text>
                          </g>
                        );
                      })}

                      {/* Active Planetary Health Polygon */}
                      <polygon
                        points={radarPolygonPoints}
                        fill="rgba(2, 132, 199, 0.18)"
                        stroke="#0284C7"
                        strokeWidth={2}
                      />
                    </svg>
                  </div>

                  <div className="md:col-span-6 space-y-3">
                    <h4 className="font-display text-sm font-semibold text-slate-900">
                      2100 Planetary Resilience Index
                    </h4>
                    {simulation.radarAxes.map((axis) => (
                      <div key={axis.label} className="space-y-1">
                        <div className="flex items-baseline justify-between text-xs">
                          <span className="font-medium text-slate-800">{axis.label}</span>
                          <span className="font-mono tabular-nums font-semibold text-slate-900">
                            {axis.score} / 100
                          </span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-150 ${
                              axis.score >= 70
                                ? 'bg-emerald-600'
                                : axis.score >= 45
                                ? 'bg-amber-600'
                                : 'bg-rose-600'
                            }`}
                            style={{ width: `${axis.score}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-slate-500">{axis.unitNote}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Console Attribution Line */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                Transient climate response model calibrated to IPCC AR6 WGI central estimates
              </span>
              <span className="font-mono tabular-nums">
                Peak Warming Year: {simulation.peakYear}
              </span>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column KPI Strip Below Hero Split */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* KPI 1 */}
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs font-mono text-slate-500">2100 Peak Warming</p>
            <div className="mt-2 flex items-baseline">
              <span className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-slate-900">
                +{simulation.peakTemp.toFixed(2)}
              </span>
              <span className="text-xs font-mono text-slate-500 ml-1.5">°C</span>
            </div>
            <p className={`mt-2 text-xs font-medium ${peakStatus.textClass}`}>
              {peakStatus.glyph} {peakStatus.label}
            </p>
          </div>

          {/* KPI 2 */}
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs font-mono text-slate-500">
              Atmospheric CO₂ ({selectedYear})
            </p>
            <div className="mt-2 flex items-baseline">
              <span className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-slate-900">
                {selectedYearPoint.co2Ppm.toFixed(1)}
              </span>
              <span className="text-xs font-mono text-slate-500 ml-1.5">ppm</span>
            </div>
            <p className="mt-2 text-xs font-mono tabular-nums text-slate-600">
              {selectedYearPoint.co2Ppm - 424.6 >= 0 ? '+' : ''}
              {(selectedYearPoint.co2Ppm - 424.6).toFixed(1)} ppm vs 2025
            </p>
          </div>

          {/* KPI 3 */}
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs font-mono text-slate-500">Projected Sea Level (2100)</p>
            <div className="mt-2 flex items-baseline">
              <span className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-slate-900">
                +{simulation.seaLevel2100.toFixed(1)}
              </span>
              <span className="text-xs font-mono text-slate-500 ml-1.5">cm</span>
            </div>
            <p className="mt-2 text-xs font-mono tabular-nums text-slate-600">
              Cumulative thermal &amp; ice melt since 1980
            </p>
          </div>

          {/* KPI 4 */}
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs font-mono text-slate-500">1.5°C Carbon Budget (2025)</p>
            <div className="mt-2 flex items-baseline">
              <span className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-slate-900">
                {simulation.budgetExhaustionYear ? simulation.budgetExhaustionYear : `${simulation.budgetRemainingGt}`}
              </span>
              <span className="text-xs font-mono text-slate-500 ml-1.5">
                {simulation.budgetExhaustionYear ? 'Exhausted' : 'Gt left'}
              </span>
            </div>
            <p
              className={`mt-2 text-xs font-medium ${
                simulation.budgetExhaustionYear ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {simulation.budgetExhaustionYear
                ? `▲ Budget depleted in ${simulation.budgetExhaustionYear}`
                : '● Within 250 GtCO₂ allowance'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
