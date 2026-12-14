import React, { useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { getWarmingStatus, SimParams, SimulationSummary } from '../data/climateModel';

interface ExportBriefModalProps {
  isOpen: boolean;
  onClose: () => void;
  params: SimParams;
  presetLabel: string;
  simulation: SimulationSummary;
  committedCount: number;
  civicAnnualTonnes: number;
}

export const ExportBriefModal: React.FC<ExportBriefModalProps> = ({
  isOpen,
  onClose,
  params,
  presetLabel,
  simulation,
  committedCount,
  civicAnnualTonnes,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const status = getWarmingStatus(simulation.peakTemp);

  const markdownBrief = [
    `# Meridian Climate Lab — Scenario Brief`,
    `Profile: ${presetLabel} (${status.label})`,
    ``,
    `## Key 2100 Outcomes`,
    `- Peak Warming Anomaly: +${simulation.peakTemp.toFixed(2)} °C (${simulation.peakYear})`,
    `- 2100 Warming Anomaly: +${simulation.temp2100.toFixed(2)} °C`,
    `- 2100 Atmospheric CO₂: ${simulation.co2_2100.toFixed(1)} ppm`,
    `- Cumulative Sea Level Rise: +${simulation.seaLevel2100.toFixed(1)} cm`,
    `- Net-Zero CO₂ Year: ${simulation.netZeroYear ?? 'Not reached by 2100'}`,
    ``,
    `## Policy Levers`,
    `- Renewable Grid Share: ${params.renewableShare}%`,
    `- Coal & Fossil Phase-Out: ${params.coalPhaseOutYear}`,
    `- Reforestation & Land Sink: ${params.reforestationMha} M ha`,
    `- Methane & Non-CO₂ Abatement: ${params.methaneAbatement}%`,
    `- Direct Carbon Removal: ${params.carbonRemovalGt.toFixed(1)} GtCO₂/yr`,
    ``,
    `## Civic Solutions Ledger`,
    `- Active Commitments: ${committedCount}`,
    `- Scaled Annual Abatement: ${civicAnnualTonnes.toFixed(1)} tCO₂e/yr`,
  ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdownBrief);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      scenario: presetLabel,
      parameters: params,
      summary: {
        peakTempC: simulation.peakTemp,
        peakYear: simulation.peakYear,
        temp2100C: simulation.temp2100,
        co2_2100Ppm: simulation.co2_2100,
        seaLevel2100Cm: simulation.seaLevel2100,
        netZeroYear: simulation.netZeroYear,
      },
      civicLedger: {
        committedInterventions: committedCount,
        annualTonnesAbated: civicAnnualTonnes,
      },
      annualSeries: simulation.series,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `meridian-climate-scenario-${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg max-w-xl w-full shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="export-modal-title" className="font-display text-lg font-bold text-slate-900">
            Export Scenario &amp; Action Brief
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-600">
            Share or archive your simulated climate trajectory, policy parameters, and committed
            civic abatement totals.
          </p>

          <pre className="p-4 bg-slate-50 border border-slate-200 rounded-md text-xs font-mono text-slate-800 overflow-x-auto max-h-64 whitespace-pre-wrap">
            {markdownBrief}
          </pre>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  <span>Copied Markdown</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Markdown</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-sky-700 rounded-md cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download JSON Series</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
