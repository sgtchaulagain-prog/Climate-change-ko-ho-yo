import React, { useEffect, useMemo, useState } from 'react';
import { ClimateSimulator } from './components/ClimateSimulator';
import { ExportBriefModal } from './components/ExportBriefModal';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { MethodologySection } from './components/MethodologySection';
import { RegionalAtlas } from './components/RegionalAtlas';
import { AdoptionScale, SolutionsLedger } from './components/SolutionsLedger';
import {
  PRESET_SCENARIOS,
  runClimateSimulation,
  SimParams,
  SOLUTIONS_CATALOG,
  SolutionItem,
} from './data/climateModel';

const STORAGE_KEY = 'meridian_climate_ledger_v1';

interface PersistedLedgerState {
  committedIds: string[];
  customSolutions: SolutionItem[];
  adoptionScale: AdoptionScale;
}

const DEFAULT_LEDGER: PersistedLedgerState = {
  committedIds: ['sol-solar-community', 'sol-transit', 'sol-plant-rich'],
  customSolutions: [],
  adoptionScale: 'campus',
};

const SCALE_HOUSEHOLDS: Record<AdoptionScale, number> = {
  personal: 1,
  campus: 250,
  district: 5000,
};

export default function App() {
  // Simulator state
  const defaultPreset = PRESET_SCENARIOS[1]; // Current Pledges
  const [activePresetId, setActivePresetId] = useState<string>(defaultPreset.id);
  const [params, setParams] = useState<SimParams>(defaultPreset.params);
  const [selectedYear, setSelectedYear] = useState<number>(2050);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [civicBoostEnabled, setCivicBoostEnabled] = useState<boolean>(false);
  const [isExportOpen, setIsExportOpen] = useState<boolean>(false);

  // Solutions Ledger persisted in localStorage
  const [ledger, setLedger] = useState<PersistedLedgerState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_LEDGER;
      const parsed = JSON.parse(raw) as Partial<PersistedLedgerState>;
      return {
        committedIds: Array.isArray(parsed.committedIds)
          ? parsed.committedIds
          : DEFAULT_LEDGER.committedIds,
        customSolutions: Array.isArray(parsed.customSolutions)
          ? parsed.customSolutions
          : [],
        adoptionScale:
          parsed.adoptionScale === 'personal' ||
          parsed.adoptionScale === 'campus' ||
          parsed.adoptionScale === 'district'
            ? parsed.adoptionScale
            : 'campus',
      };
    } catch {
      return DEFAULT_LEDGER;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ledger));
    } catch {
      // Ignore quota errors
    }
  }, [ledger]);

  // Playback timer for 2025 -> 2100 year scrubber
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setSelectedYear((prev) => {
        if (prev >= 2100) {
          setIsPlaying(false);
          return 2100;
        }
        return prev + 1;
      });
    }, 90);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const allSolutions = useMemo(
    () => [...SOLUTIONS_CATALOG, ...ledger.customSolutions],
    [ledger.customSolutions]
  );

  const civicMetrics = useMemo(() => {
    const selected = allSolutions.filter((s) => ledger.committedIds.includes(s.id));
    const perUnitTonnes = selected.reduce((sum, s) => sum + s.annualTonnesPerUnit, 0);
    const totalScaledTonnes = perUnitTonnes * SCALE_HOUSEHOLDS[ledger.adoptionScale];
    // Map engagement fraction (0..1) to a realistic policy-adoption civic multiplier
    const engagementRatio = Math.min(1, perUnitTonnes / 14);
    const scaleBonus =
      ledger.adoptionScale === 'district'
        ? 1.0
        : ledger.adoptionScale === 'campus'
        ? 0.65
        : 0.35;
    const boostFactor = civicBoostEnabled ? engagementRatio * scaleBonus : 0;
    return {
      count: selected.length,
      totalScaledTonnes,
      boostFactor,
    };
  }, [allSolutions, ledger.committedIds, ledger.adoptionScale, civicBoostEnabled]);

  const simulation = useMemo(
    () => runClimateSimulation(params, civicMetrics.boostFactor),
    [params, civicMetrics.boostFactor]
  );

  const activePresetLabel = useMemo(() => {
    if (activePresetId === 'custom') return 'Custom Mix';
    return PRESET_SCENARIOS.find((p) => p.id === activePresetId)?.shortLabel ?? 'Custom Mix';
  }, [activePresetId]);

  const handleSelectPreset = (presetId: string) => {
    const found = PRESET_SCENARIOS.find((p) => p.id === presetId);
    if (!found) return;
    setActivePresetId(found.id);
    setParams(found.params);
  };

  const handleChangeParam = (key: keyof SimParams, value: number) => {
    setActivePresetId('custom');
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  const handleReset = () => {
    setActivePresetId(defaultPreset.id);
    setParams(defaultPreset.params);
    setSelectedYear(2050);
    setIsPlaying(false);
    setCivicBoostEnabled(false);
  };

  const handleTogglePlay = () => {
    if (!isPlaying && selectedYear >= 2100) {
      setSelectedYear(2025);
    }
    setIsPlaying((prev) => !prev);
  };

  const handleToggleCommit = (id: string) => {
    setLedger((prev) => {
      const exists = prev.committedIds.includes(id);
      return {
        ...prev,
        committedIds: exists
          ? prev.committedIds.filter((x) => x !== id)
          : [...prev.committedIds, id],
      };
    });
  };

  const handleAddCustomSolution = (item: Omit<SolutionItem, 'id'>) => {
    const newId = `custom-${Date.now()}`;
    const created: SolutionItem = { ...item, id: newId };
    setLedger((prev) => ({
      ...prev,
      customSolutions: [created, ...prev.customSolutions],
      committedIds: [...prev.committedIds, newId],
    }));
  };

  const handleRemoveCustomSolution = (id: string) => {
    setLedger((prev) => ({
      ...prev,
      customSolutions: prev.customSolutions.filter((s) => s.id !== id),
      committedIds: prev.committedIds.filter((c) => c !== id),
    }));
  };

  const handleResetSavedLedger = () => {
    setLedger(DEFAULT_LEDGER);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header onOpenExport={() => setIsExportOpen(true)} />

      <main className="flex-1">
        <HeroSection
          peakTemp={simulation.peakTemp}
          selectedPresetLabel={activePresetLabel}
        />

        <ClimateSimulator
          params={params}
          activePresetId={activePresetId}
          selectedYear={selectedYear}
          isPlaying={isPlaying}
          civicBoostEnabled={civicBoostEnabled}
          civicAnnualTonnes={civicMetrics.totalScaledTonnes}
          simulation={simulation}
          onSelectPreset={handleSelectPreset}
          onChangeParam={handleChangeParam}
          onSelectYear={setSelectedYear}
          onTogglePlay={handleTogglePlay}
          onReset={handleReset}
          onToggleCivicBoost={() => setCivicBoostEnabled((prev) => !prev)}
        />

        <RegionalAtlas simulation={simulation} selectedYear={selectedYear} />

        <SolutionsLedger
          solutions={SOLUTIONS_CATALOG}
          committedIds={ledger.committedIds}
          customSolutions={ledger.customSolutions}
          adoptionScale={ledger.adoptionScale}
          civicBoostEnabled={civicBoostEnabled}
          onToggleCommit={handleToggleCommit}
          onChangeScale={(scale) => setLedger((prev) => ({ ...prev, adoptionScale: scale }))}
          onAddCustomSolution={handleAddCustomSolution}
          onRemoveCustomSolution={handleRemoveCustomSolution}
          onToggleCivicBoost={() => setCivicBoostEnabled((prev) => !prev)}
        />

        <MethodologySection
          simulation={simulation}
          activePresetLabel={activePresetLabel}
        />
      </main>

      <footer className="bg-slate-50 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-display font-semibold text-slate-800">Meridian Climate Lab</span>
            <span aria-hidden="true">·</span>
            <span>Open Climate Modeling &amp; Civic Action Platform</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a href="#simulator" className="hover:text-slate-800">
              Simulator
            </a>
            <a href="#atlas" className="hover:text-slate-800">
              Regional Atlas
            </a>
            <a href="#solutions" className="hover:text-slate-800">
              Solutions Ledger
            </a>
            <button
              type="button"
              onClick={handleResetSavedLedger}
              className="text-slate-600 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
            >
              Reset Saved Ledger
            </button>
          </div>
        </div>
      </footer>

      <ExportBriefModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        params={params}
        presetLabel={activePresetLabel}
        simulation={simulation}
        committedCount={civicMetrics.count}
        civicAnnualTonnes={civicMetrics.totalScaledTonnes}
      />
    </div>
  );
}
