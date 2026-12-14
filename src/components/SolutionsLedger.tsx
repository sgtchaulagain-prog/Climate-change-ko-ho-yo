import React, { useMemo, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { SolutionItem } from '../data/climateModel';

export type AdoptionScale = 'personal' | 'campus' | 'district';

interface SolutionsLedgerProps {
  solutions: SolutionItem[];
  committedIds: string[];
  customSolutions: SolutionItem[];
  adoptionScale: AdoptionScale;
  civicBoostEnabled: boolean;
  onToggleCommit: (id: string) => void;
  onChangeScale: (scale: AdoptionScale) => void;
  onAddCustomSolution: (item: Omit<SolutionItem, 'id'>) => void;
  onRemoveCustomSolution: (id: string) => void;
  onToggleCivicBoost: () => void;
}

const SCALE_CONFIG: Record<AdoptionScale, { label: string; households: number; unitLabel: string }> = {
  personal: { label: 'Personal Household', households: 1, unitLabel: '1 household' },
  campus: { label: 'Campus / Team (250)', households: 250, unitLabel: '250 households' },
  district: { label: 'City District (5,000)', households: 5000, unitLabel: '5,000 households' },
};

const SECTORS: Array<'All' | SolutionItem['sector']> = [
  'All',
  'Energy',
  'Mobility',
  'Food & Land',
  'Civic Policy',
];

export const SolutionsLedger: React.FC<SolutionsLedgerProps> = ({
  solutions,
  committedIds,
  customSolutions,
  adoptionScale,
  civicBoostEnabled,
  onToggleCommit,
  onChangeScale,
  onAddCustomSolution,
  onRemoveCustomSolution,
  onToggleCivicBoost,
}) => {
  const [sectorFilter, setSectorFilter] = useState<'All' | SolutionItem['sector']>('All');
  const [imgError, setImgError] = useState(false);

  // Custom action form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customSector, setCustomSector] = useState<SolutionItem['sector']>('Civic Policy');
  const [customTonnes, setCustomTonnes] = useState('1.8');
  const [customDesc, setCustomDesc] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const allItems = useMemo(() => [...solutions, ...customSolutions], [solutions, customSolutions]);

  const filteredItems = useMemo(() => {
    if (sectorFilter === 'All') return allItems;
    return allItems.filter((item) => item.sector === sectorFilter);
  }, [allItems, sectorFilter]);

  const scaleMeta = SCALE_CONFIG[adoptionScale];

  const totals = useMemo(() => {
    const selected = allItems.filter((item) => committedIds.includes(item.id));
    const perUnitTonnes = selected.reduce((acc, s) => acc + s.annualTonnesPerUnit, 0);
    const weightedMultiplier =
      selected.length > 0
        ? selected.reduce((acc, s) => acc + s.civicMultiplier, 0) / selected.length
        : 1;
    const totalScaledTonnes = perUnitTonnes * scaleMeta.households;
    return {
      count: selected.length,
      perUnitTonnes,
      weightedMultiplier,
      totalScaledTonnes,
    };
  }, [allItems, committedIds, scaleMeta.households]);

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customTitle.trim();
    const parsedTonnes = Number(customTonnes);
    if (trimmed.length < 3) {
      setFormError('Enter an intervention title of at least 3 characters.');
      return;
    }
    if (Number.isNaN(parsedTonnes) || parsedTonnes <= 0 || parsedTonnes > 50) {
      setFormError('Annual reduction must be between 0.1 and 50 tCO₂e.');
      return;
    }
    setFormError(null);
    onAddCustomSolution({
      title: trimmed,
      sector: customSector,
      annualTonnesPerUnit: +parsedTonnes.toFixed(1),
      civicMultiplier: 1.5,
      costTier: 'Low Cost',
      description:
        customDesc.trim() ||
        'Local community mitigation initiative logged in Meridian Climate Lab.',
    });
    setCustomTitle('');
    setCustomTonnes('1.8');
    setCustomDesc('');
    setShowAddForm(false);
  };

  return (
    <section id="solutions" className="py-12 lg:py-16 bg-slate-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header & Scale Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <p className="text-xs font-mono text-slate-500 mb-2">
              03. Civic &amp; Community Action Ledger
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 [text-wrap:balance]">
              Translate Policy Targets into Quantified Local Action
            </h2>
          </div>

          <div
            role="group"
            aria-label="Adoption scale"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg border border-slate-200 self-start"
          >
            {(Object.keys(SCALE_CONFIG) as AdoptionScale[]).map((scaleKey) => {
              const active = adoptionScale === scaleKey;
              return (
                <button
                  key={scaleKey}
                  type="button"
                  onClick={() => onChangeScale(scaleKey)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {SCALE_CONFIG[scaleKey].label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Summary & Visual Spotlight Strip */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8 items-stretch">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
            <div className="relative h-48 bg-slate-900 overflow-hidden">
              {!imgError ? (
                <img
                  src="/src/assets/images/solution_clean_grid_1797255081172.jpg"
                  alt="Offshore wind turbines and coastal solar arrays at sunset"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-slate-800 to-sky-950 flex items-center justify-center text-slate-200 text-xs font-mono">
                  Clean Energy Transition Infrastructure
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent pointer-events-none" />
              <p className="absolute bottom-3 left-4 text-xs font-mono text-slate-200">
                Clean Electrification &amp; Community Procurement
              </p>
            </div>

            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <p className="text-xs font-mono text-slate-500">Committed Abatement ({scaleMeta.unitLabel})</p>
                <div className="mt-2 flex items-baseline">
                  <span className="font-mono text-3xl font-bold tabular-nums text-slate-900">
                    {totals.totalScaledTonnes.toLocaleString(undefined, {
                      maximumFractionDigits: 1,
                    })}
                  </span>
                  <span className="text-xs font-mono text-slate-500 ml-2">tCO₂e / year</span>
                </div>
                <p className="mt-2 text-xs text-slate-600">
                  {totals.count} of {allItems.length} interventions active · Avg policy ripple{' '}
                  <span className="font-mono font-semibold text-slate-900">
                    {totals.weightedMultiplier.toFixed(2)}x
                  </span>
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onToggleCivicBoost}
                  className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    civicBoostEnabled
                      ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                      : 'bg-slate-900 text-white hover:bg-sky-700'
                  }`}
                >
                  {civicBoostEnabled ? 'Synced to Trajectory Console' : 'Sync Boost to Simulator'}
                </button>
                <a
                  href="#simulator"
                  className="text-xs font-medium text-sky-700 hover:text-sky-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                >
                  View Curve Impact
                </a>
              </div>
            </div>
          </div>

          {/* Right Filterable Interventions Matrix */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-200">
                <div role="tablist" aria-label="Filter solutions by sector" className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                  {SECTORS.map((sec) => {
                    const active = sectorFilter === sec;
                    return (
                      <button
                        key={sec}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSectorFilter(sec)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {sec}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => setShowAddForm((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{showAddForm ? 'Close Form' : 'Add Custom Action'}</span>
                </button>
              </div>

              {showAddForm && (
                <form
                  onSubmit={handleCreateCustom}
                  className="mb-5 p-4 bg-slate-50 border border-slate-200 rounded-md space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label htmlFor="custom-title" className="block text-xs font-medium text-slate-700 mb-1">
                        Initiative Title
                      </label>
                      <input
                        id="custom-title"
                        type="text"
                        value={customTitle}
                        onChange={(e) => setCustomTitle(e.target.value)}
                        placeholder="e.g., Campus Bike Share Expansion"
                        className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-2 focus:outline-sky-600"
                      />
                    </div>
                    <div>
                      <label htmlFor="custom-tonnes" className="block text-xs font-medium text-slate-700 mb-1">
                        tCO₂e / yr saved
                      </label>
                      <input
                        id="custom-tonnes"
                        type="number"
                        step="0.1"
                        min="0.1"
                        max="50"
                        value={customTonnes}
                        onChange={(e) => setCustomTonnes(e.target.value)}
                        className="w-full px-3 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-md focus:outline-2 focus:outline-sky-600"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="custom-sector" className="block text-xs font-medium text-slate-700 mb-1">
                        Sector
                      </label>
                      <select
                        id="custom-sector"
                        value={customSector}
                        onChange={(e) => setCustomSector(e.target.value as SolutionItem['sector'])}
                        className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-2 focus:outline-sky-600"
                      >
                        <option value="Energy">Energy</option>
                        <option value="Mobility">Mobility</option>
                        <option value="Food & Land">Food &amp; Land</option>
                        <option value="Civic Policy">Civic Policy</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="custom-desc" className="block text-xs font-medium text-slate-700 mb-1">
                        Notes (Optional)
                      </label>
                      <input
                        id="custom-desc"
                        type="text"
                        value={customDesc}
                        onChange={(e) => setCustomDesc(e.target.value)}
                        placeholder="Brief implementation note"
                        className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-2 focus:outline-sky-600"
                      />
                    </div>
                  </div>
                  {formError && <p className="text-xs text-rose-700 font-medium">{formError}</p>}
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-4 py-1.5 text-xs font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-md cursor-pointer"
                    >
                      Save Intervention
                    </button>
                  </div>
                </form>
              )}

              {/* Intervention List */}
              {filteredItems.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  No interventions listed for this sector yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-200 max-h-[420px] overflow-y-auto pr-1">
                  {filteredItems.map((item) => {
                    const isCommitted = committedIds.includes(item.id);
                    const isCustom = item.id.startsWith('custom-');
                    return (
                      <div
                        key={item.id}
                        className="py-3.5 flex items-start justify-between gap-4"
                      >
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() => onToggleCommit(item.id)}
                            aria-pressed={isCommitted}
                            aria-label={`${isCommitted ? 'Remove' : 'Commit to'} ${item.title}`}
                            className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                              isCommitted
                                ? 'bg-emerald-700 border-emerald-700 text-white'
                                : 'bg-white border-slate-300 hover:border-slate-500'
                            }`}
                          >
                            {isCommitted && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                          </button>

                          <div>
                            <p className="text-sm font-semibold text-slate-900 leading-snug">
                              {item.title}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {item.sector} <span aria-hidden="true">·</span> {item.costTier}{' '}
                              <span aria-hidden="true">·</span> {item.civicMultiplier}x civic leverage
                            </p>
                            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                              {item.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-xs font-semibold tabular-nums text-slate-900">
                            -{(item.annualTonnesPerUnit * scaleMeta.households).toLocaleString(undefined, { maximumFractionDigits: 1 })} t
                          </span>
                          {isCustom && (
                            <button
                              type="button"
                              onClick={() => onRemoveCustomSolution(item.id)}
                              aria-label={`Delete ${item.title}`}
                              className="p-1 text-slate-400 hover:text-rose-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
