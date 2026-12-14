import React, { useState } from 'react';
import { ArrowDownRight, Compass } from 'lucide-react';

interface HeroSectionProps {
  peakTemp: number;
  selectedPresetLabel: string;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ peakTemp, selectedPresetLabel }) => {
  const [imgError, setImgError] = useState(false);

  return (
    <section id="top" className="border-b border-slate-200 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left Editorial Claim Column */}
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 mb-5">
                <span>IPCC AR6 Calibrated</span>
                <span aria-hidden="true">·</span>
                <span>1980–2100 Horizon</span>
                <span aria-hidden="true">·</span>
                <span>6 Tipping Systems</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.08] [text-wrap:balance] max-w-xl">
                Model planetary warming and test decarbonization pathways in real time.
              </h1>

              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Adjust global energy, methane, reforestation, and carbon removal levers to inspect
                temperature trajectories, regional biome tipping thresholds, and measurable civic
                mitigation plans.
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <a
                  href="#simulator"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 focus-visible:outline-offset-2"
                >
                  <span>Open Trajectory Console</span>
                  <ArrowDownRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
                <a
                  href="#atlas"
                  className="text-sm font-medium text-slate-700 hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 py-2"
                >
                  Inspect Tipping Atlas
                </a>
              </div>

              <div className="text-xs font-mono tabular-nums text-slate-500">
                Active Model: <span className="text-slate-900 font-medium">{selectedPresetLabel}</span>{' '}
                <span aria-hidden="true">/</span>{' '}
                <span className="text-slate-900 font-medium">+{peakTemp.toFixed(2)} °C</span>
              </div>
            </div>
          </div>

          {/* Right Documentary Observatory Frame */}
          <div className="lg:col-span-6 flex">
            <div className="relative w-full min-h-[280px] lg:min-h-[360px] rounded-lg overflow-hidden border border-slate-200 bg-slate-900">
              {!imgError ? (
                <img
                  src="/src/assets/images/hero_climate_observatory_1797255080718.jpg"
                  alt="High-altitude polar atmospheric observatory ridge overlooking Earth's sunlit horizon"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover lg:absolute lg:inset-0"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 text-slate-200">
                  <Compass className="w-10 h-10 text-sky-400 mb-3" aria-hidden="true" />
                  <p className="font-display text-lg font-semibold">Polar Atmospheric Observatory</p>
                  <p className="text-xs font-mono text-slate-400 mt-1">78°S 160°E · 424.6 ppm CO₂ Baseline</p>
                </div>
              )}

              {/* Measured scrim ensuring 4.5:1+ contrast */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent pointer-events-none" />

              <div className="absolute bottom-0 inset-x-0 p-5 flex flex-wrap items-end justify-between gap-4 text-white">
                <div>
                  <p className="text-xs font-mono text-slate-300">
                    Atmospheric Reference · Mauna Loa &amp; Polar Stations
                  </p>
                  <p className="text-sm font-medium mt-0.5">
                    2025 Baseline: +1.28 °C Anomaly · 424.6 ppm CO₂
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-200">
                  +0.21 °C / decade trend
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
