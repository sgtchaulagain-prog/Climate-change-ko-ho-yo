import React from 'react';
import { getWarmingStatus, SimulationSummary } from '../data/climateModel';

interface MethodologySectionProps {
  simulation: SimulationSummary;
  activePresetLabel: string;
}

const REFERENCE_PATHWAYS = [
  {
    name: 'IPCC SSP1-1.9 (1.5°C Low Overshoot)',
    co2_2050: '390 ppm',
    co2_2100: '350 ppm',
    temp2050: '+1.5 °C',
    temp2100: '+1.4 °C',
    slr2100: '+38 cm',
  },
  {
    name: 'IPCC SSP2-4.5 (Intermediate)',
    co2_2050: '495 ppm',
    co2_2100: '602 ppm',
    temp2050: '+2.0 °C',
    temp2100: '+2.7 °C',
    slr2100: '+56 cm',
  },
  {
    name: 'IPCC SSP3-7.0 (Regional Rivalry)',
    co2_2050: '545 ppm',
    co2_2100: '867 ppm',
    temp2050: '+2.1 °C',
    temp2100: '+3.6 °C',
    slr2100: '+68 cm',
  },
];

export const MethodologySection: React.FC<MethodologySectionProps> = ({
  simulation,
  activePresetLabel,
}) => {
  const pt2050 = simulation.series.find((p) => p.year === 2050) ?? simulation.series[0];
  const pt2100 = simulation.series[simulation.series.length - 1];
  const status = getWarmingStatus(simulation.peakTemp);

  return (
    <section id="methodology" className="py-12 lg:py-16 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-mono text-slate-500 mb-2">
            04. Model Calibration &amp; Reference Pathways
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 [text-wrap:balance]">
            Reduced-Complexity Earth System Equations
          </h2>
        </div>

        {/* 3-Column Physical Equations (Hairline borders only, no thick left accent borders) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <div className="p-6 bg-slate-50 border border-slate-200 rounded-lg">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Logarithmic Radiative Forcing
            </h3>
            <p className="mt-2 font-mono text-xs text-sky-800 bg-white border border-slate-200 rounded px-3 py-2">
              ΔF_CO₂ = 5.35 · ln(C(t) / 278 ppm)
            </p>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Atmospheric CO₂ concentration updates annually from net fossil, land-sink, and CDR
              fluxes with a 47% airborne fraction and ocean equilibration decay.
            </p>
          </div>

          <div className="p-6 bg-slate-50 border border-slate-200 rounded-lg">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Ocean Thermal Inertia
            </h3>
            <p className="mt-2 font-mono text-xs text-sky-800 bg-white border border-slate-200 rounded px-3 py-2">
              dT/dt = (T_eq(F) − T(t)) / τ_ocean
            </p>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Global surface warming relaxes toward equilibrium sensitivity (3.0°C per CO₂ doubling)
              with a 22-year effective deep-ocean thermal response lag.
            </p>
          </div>

          <div className="p-6 bg-slate-50 border border-slate-200 rounded-lg">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Non-CO₂ &amp; Cryosphere Coupling
            </h3>
            <p className="mt-2 font-mono text-xs text-sky-800 bg-white border border-slate-200 rounded px-3 py-2">
              ΔSLR/yr = 0.28 + 0.46 · max(0, ΔT − 0.5)
            </p>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Short-lived methane forcing is modulated directly by abatement controls, driving rapid
              near-term slope shifts and regional polar amplification.
            </p>
          </div>
        </div>

        {/* IPCC Benchmark Comparison Table */}
        <div className="border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Active Trajectory vs. IPCC AR6 Benchmark Scenarios
            </h3>
            <span className="text-xs font-mono text-slate-500">
              Baseline relative to 1850–1900 pre-industrial mean
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-mono text-slate-500 bg-white">
                  <th className="py-3 px-6 font-medium">Scenario Pathway</th>
                  <th className="py-3 px-4 font-medium">2050 CO₂</th>
                  <th className="py-3 px-4 font-medium">2100 CO₂</th>
                  <th className="py-3 px-4 font-medium">2050 ΔT</th>
                  <th className="py-3 px-4 font-medium">2100 ΔT</th>
                  <th className="py-3 px-6 font-medium">2100 Sea Level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr className="bg-sky-50/60 font-medium text-slate-900">
                  <td className="py-3.5 px-6">
                    <span>Your Active Scenario ({activePresetLabel})</span>
                    <span className={`ml-2 text-xs font-semibold ${status.textClass}`}>
                      {status.glyph} {status.label}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono tabular-nums">{pt2050.co2Ppm.toFixed(1)} ppm</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums">{pt2100.co2Ppm.toFixed(1)} ppm</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums">+{pt2050.tempAnomaly.toFixed(2)} °C</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums">+{pt2100.tempAnomaly.toFixed(2)} °C</td>
                  <td className="py-3.5 px-6 font-mono tabular-nums">+{pt2100.seaLevelCm.toFixed(1)} cm</td>
                </tr>
                {REFERENCE_PATHWAYS.map((row) => (
                  <tr key={row.name} className="bg-white text-slate-700">
                    <td className="py-3.5 px-6">{row.name}</td>
                    <td className="py-3.5 px-4 font-mono tabular-nums">{row.co2_2050}</td>
                    <td className="py-3.5 px-4 font-mono tabular-nums">{row.co2_2100}</td>
                    <td className="py-3.5 px-4 font-mono tabular-nums">{row.temp2050}</td>
                    <td className="py-3.5 px-4 font-mono tabular-nums">{row.temp2100}</td>
                    <td className="py-3.5 px-6 font-mono tabular-nums">{row.slr2100}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
};
