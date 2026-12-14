export interface SimParams {
  renewableShare: number; // % (20 - 100)
  coalPhaseOutYear: number; // year (2028 - 2075)
  reforestationMha: number; // Million hectares (0 - 1200)
  methaneAbatement: number; // % (0 - 85)
  carbonRemovalGt: number; // Gt CO2 / yr at scale (0 - 12)
}

export interface PresetScenario {
  id: string;
  label: string;
  shortLabel: string;
  summary: string;
  params: SimParams;
}

export interface YearDataPoint {
  year: number;
  isHistorical: boolean;
  tempAnomaly: number; // °C above 1850-1900 pre-industrial
  tempLow: number; // 17th percentile uncertainty bound
  tempHigh: number; // 83rd percentile uncertainty bound
  co2Ppm: number; // atmospheric ppm
  netEmissionsGt: number; // Gt CO2/yr
  seaLevelCm: number; // cumulative cm since 1980
}

export interface SimulationSummary {
  series: YearDataPoint[];
  peakTemp: number;
  peakYear: number;
  temp2100: number;
  co2_2100: number;
  seaLevel2100: number;
  netZeroYear: number | null;
  budgetRemainingGt: number;
  budgetExhaustionYear: number | null;
  radarAxes: {
    label: string;
    score: number; // 0-100 health index
    unitNote: string;
  }[];
}

export interface TippingBiome {
  id: string;
  name: string;
  regionLabel: string;
  coordinates: string;
  mapX: number; // SVG viewBox 0..1000
  mapY: number; // SVG viewBox 0..500
  amplificationFactor: number; // regional warming multiplier vs global mean
  tippingThresholdC: number; // global °C threshold where risk escalates
  criticalThresholdC: number; // global °C where irreversible shift dominates
  imagePath?: string;
  visualType: 'arctic' | 'forest' | 'grid' | 'ocean' | 'coral' | 'glacier';
  feedbackMechanism: string;
  policyLeverage: string;
}

export interface SolutionItem {
  id: string;
  title: string;
  sector: 'Energy' | 'Mobility' | 'Food & Land' | 'Civic Policy';
  annualTonnesPerUnit: number; // tCO2e/yr per household/individual action
  civicMultiplier: number; // community leverage factor
  description: string;
  costTier: 'Zero Cost' | 'Low Cost' | 'Capital Shift';
}

export const PRESET_SCENARIOS: PresetScenario[] = [
  {
    id: 'bau',
    label: 'High-Emissions Baseline',
    shortLabel: 'Baseline',
    summary: 'Slow grid transition with delayed fossil phase-out and minimal carbon removal.',
    params: {
      renewableShare: 30,
      coalPhaseOutYear: 2070,
      reforestationMha: 80,
      methaneAbatement: 8,
      carbonRemovalGt: 0.4,
    },
  },
  {
    id: 'pledges',
    label: 'Current Pledges',
    shortLabel: 'Current Pledges',
    summary: 'Existing nationally determined contributions implemented through mid-century.',
    params: {
      renewableShare: 60,
      coalPhaseOutYear: 2048,
      reforestationMha: 300,
      methaneAbatement: 30,
      carbonRemovalGt: 1.8,
    },
  },
  {
    id: 'paris',
    label: 'Paris 1.5°C Aligned',
    shortLabel: 'Paris 1.5°C',
    summary: 'Rapid clean electrification, steep methane cuts, and scaled nature restoration.',
    params: {
      renewableShare: 90,
      coalPhaseOutYear: 2033,
      reforestationMha: 760,
      methaneAbatement: 65,
      carbonRemovalGt: 6.5,
    },
  },
  {
    id: 'drawdown',
    label: 'Net-Negative Drawdown',
    shortLabel: 'Drawdown',
    summary: 'Maximum industrial decarbonization paired with global carbon removal deployment.',
    params: {
      renewableShare: 98,
      coalPhaseOutYear: 2029,
      reforestationMha: 1050,
      methaneAbatement: 80,
      carbonRemovalGt: 10.5,
    },
  },
];

// Historical observational anchor series (HadCRUT5 + NOAA Mauna Loa smoothed)
const HISTORICAL_ANCHORS: Array<{ year: number; temp: number; co2: number; slr: number; emit: number }> = [
  { year: 1980, temp: 0.34, co2: 338.7, slr: 0.0, emit: 19.5 },
  { year: 1985, temp: 0.39, co2: 346.1, slr: 1.2, emit: 20.3 },
  { year: 1990, temp: 0.49, co2: 354.4, slr: 2.6, emit: 22.7 },
  { year: 1995, temp: 0.56, co2: 360.8, slr: 4.1, emit: 23.5 },
  { year: 2000, temp: 0.65, co2: 369.5, slr: 5.7, emit: 25.5 },
  { year: 2005, temp: 0.78, co2: 379.8, slr: 7.4, emit: 29.6 },
  { year: 2010, temp: 0.89, co2: 389.9, slr: 9.2, emit: 33.4 },
  { year: 2015, temp: 1.04, co2: 400.8, slr: 11.1, emit: 35.5 },
  { year: 2020, temp: 1.19, co2: 414.2, slr: 12.9, emit: 35.1 },
  { year: 2025, temp: 1.28, co2: 424.6, slr: 14.6, emit: 37.4 },
];

function interpolateHistorical(year: number): YearDataPoint {
  for (let i = 0; i < HISTORICAL_ANCHORS.length - 1; i++) {
    const a = HISTORICAL_ANCHORS[i];
    const b = HISTORICAL_ANCHORS[i + 1];
    if (year >= a.year && year <= b.year) {
      const t = (year - a.year) / (b.year - a.year);
      const temp = +(a.temp + (b.temp - a.temp) * t).toFixed(2);
      return {
        year,
        isHistorical: true,
        tempAnomaly: temp,
        tempLow: +(temp - 0.05).toFixed(2),
        tempHigh: +(temp + 0.05).toFixed(2),
        co2Ppm: +(a.co2 + (b.co2 - a.co2) * t).toFixed(1),
        netEmissionsGt: +(a.emit + (b.emit - a.emit) * t).toFixed(1),
        seaLevelCm: +(a.slr + (b.slr - a.slr) * t).toFixed(1),
      };
    }
  }
  const last = HISTORICAL_ANCHORS[HISTORICAL_ANCHORS.length - 1];
  return {
    year,
    isHistorical: true,
    tempAnomaly: last.temp,
    tempLow: +(last.temp - 0.05).toFixed(2),
    tempHigh: +(last.temp + 0.05).toFixed(2),
    co2Ppm: last.co2,
    netEmissionsGt: last.emit,
    seaLevelCm: last.slr,
  };
}

export function runClimateSimulation(params: SimParams, civicBoostFactor = 0): SimulationSummary {
  // Apply optional civic boost from Solutions Ledger (up to +10% grid/methane/reforestation push)
  const effectiveRenewables = Math.min(100, params.renewableShare + civicBoostFactor * 6);
  const effectiveMethane = Math.min(85, params.methaneAbatement + civicBoostFactor * 8);
  const effectiveReforest = Math.min(1200, params.reforestationMha + civicBoostFactor * 75);
  const effectivePhaseOut = Math.max(2028, params.coalPhaseOutYear - Math.round(civicBoostFactor * 3));
  const effectiveCDR = Math.min(12, params.carbonRemovalGt + civicBoostFactor * 0.6);

  const series: YearDataPoint[] = [];

  for (let y = 1980; y < 2025; y++) {
    series.push(interpolateHistorical(y));
  }

  let currentCo2 = 424.6;
  let currentTemp = 1.28;
  let currentSlr = 14.6;
  let cumulativeBudgetUsed = 0; // Remaining 1.5°C (50% likelihood) budget from 2025 ~ 250 GtCO2
  const initialBudget2025 = 250;
  let budgetExhaustionYear: number | null = null;
  let netZeroYear: number | null = null;

  // Residual hard-to-abate fossil emissions depend on renewable share
  const residualFloorGt = 1.8 + ((100 - effectiveRenewables) / 80) * 28.0;
  const phaseSpan = Math.max(4, effectivePhaseOut - 2025);

  for (let y = 2025; y <= 2100; y++) {
    const dt = y - 2025;
    // Logistic decay of fossil CO2 from 37.4 Gt/yr toward residualFloorGt
    const midpoint = phaseSpan * 0.65;
    const steepness = 3.2 / phaseSpan;
    const transitionProgress =
      1 / (1 + Math.exp(-steepness * (dt - midpoint))) - 1 / (1 + Math.exp(steepness * midpoint));
    const normProgress = Math.min(1, Math.max(0, transitionProgress / (1 - 1 / (1 + Math.exp(steepness * midpoint)))));

    const fossilGt = 37.4 - (37.4 - residualFloorGt) * normProgress;

    // Land use sink: deforestation penalty if reforestation < 150 Mha, otherwise net sink
    const landRamp = Math.min(1, dt / 25);
    const landFluxGt = (150 - effectiveReforest) * 0.0068 * landRamp + (effectiveReforest < 150 ? 1.2 : 0);

    // Direct Carbon Removal ramps smoothly over 28 years
    const cdrRamp = 1 / (1 + Math.exp(-0.18 * (dt - 14)));
    const cdrGt = effectiveCDR * cdrRamp;

    const netEmissionsGt = fossilGt + landFluxGt - cdrGt;

    if (y > 2025) {
      cumulativeBudgetUsed += Math.max(0, netEmissionsGt);
      if (budgetExhaustionYear === null && cumulativeBudgetUsed >= initialBudget2025) {
        budgetExhaustionYear = y;
      }
      if (netZeroYear === null && netEmissionsGt <= 0) {
        netZeroYear = y;
      }
    }

    // Atmospheric CO2 update: ~47% airborne fraction of net emissions + slow natural ocean sink
    const airborneGt = netEmissionsGt * 0.47;
    const oceanEquilibrationPpm = (currentCo2 - 280) * 0.0022;
    if (y > 2025) {
      currentCo2 = Math.max(335, currentCo2 + airborneGt / 7.81 - oceanEquilibrationPpm);
    }

    // Radiative forcing from CO2 + non-CO2 (CH4, N2O)
    const forcingCo2 = 5.35 * Math.log(currentCo2 / 278);
    // Baseline non-CO2 forcing in 2025 is ~0.68 W/m2; methane abatement reduces it over 20 years
    const methaneRamp = Math.min(1, dt / 20);
    const forcingNonCo2 = 0.68 * (1 - (effectiveMethane / 100) * 0.72 * methaneRamp) + (effectiveRenewables < 50 ? 0.14 * methaneRamp : 0);
    const totalForcing = forcingCo2 + forcingNonCo2;

    // Equilibrium target warming (~0.76 °C per W/m2 net effective sensitivity)
    const equilibriumTemp = Math.max(1.05, totalForcing * 0.76);
    if (y > 2025) {
      // Thermal inertia relaxation (~22 year effective ocean response time)
      currentTemp = currentTemp + (equilibriumTemp - currentTemp) * 0.058;
    }

    // Sea level rise: semi-empirical rate proportional to warming above 0.2°C
    if (y > 2025) {
      const annualRateCm = 0.28 + Math.max(0, currentTemp - 0.5) * 0.46;
      currentSlr += annualRateCm;
    }

    const spread = 0.05 + dt * 0.0042 * (0.7 + currentTemp * 0.18);

    series.push({
      year: y,
      isHistorical: y === 2025,
      tempAnomaly: +currentTemp.toFixed(2),
      tempLow: +Math.max(0.85, currentTemp - spread).toFixed(2),
      tempHigh: +(currentTemp + spread * 1.15).toFixed(2),
      co2Ppm: +currentCo2.toFixed(1),
      netEmissionsGt: +netEmissionsGt.toFixed(1),
      seaLevelCm: +currentSlr.toFixed(1),
    });
  }

  const futureSeries = series.filter((d) => d.year >= 2025);
  let peakPoint = futureSeries[0];
  for (const pt of futureSeries) {
    if (pt.tempAnomaly > peakPoint.tempAnomaly) {
      peakPoint = pt;
    }
  }
  const point2100 = series[series.length - 1];
  const budgetRemainingGt = Math.max(0, Math.round(initialBudget2025 - cumulativeBudgetUsed));

  // Planetary Health Radar Axes (0 = severe breakdown, 100 = resilient)
  const clampScore = (v: number) => Math.round(Math.max(12, Math.min(98, v)));
  const t2100 = point2100.tempAnomaly;

  const radarAxes = [
    {
      label: 'Cryosphere',
      score: clampScore(108 - (peakPoint.tempAnomaly - 1.1) * 44),
      unitNote: 'Ice sheet & permafrost retention',
    },
    {
      label: 'Ocean Chemistry',
      score: clampScore(106 - (point2100.co2Ppm - 350) * 0.28),
      unitNote: 'Surface pH & aragonite saturation',
    },
    {
      label: 'Forest Carbon',
      score: clampScore(48 + (effectiveReforest / 1200) * 45 - Math.max(0, t2100 - 1.8) * 18),
      unitNote: 'Terrestrial net sink capacity',
    },
    {
      label: 'Albedo',
      score: clampScore(102 - (peakPoint.tempAnomaly - 1.15) * 38),
      unitNote: 'Polar solar reflectivity',
    },
    {
      label: 'Food Security',
      score: clampScore(100 - Math.max(0, t2100 - 1.2) * 34 + (effectiveMethane / 100) * 8),
      unitNote: 'Staple yield & monsoon stability',
    },
    {
      label: 'Coastal Stability',
      score: clampScore(105 - (point2100.seaLevelCm - 25) * 0.85),
      unitNote: 'Delta & urban shoreline buffer',
    },
  ];

  return {
    series,
    peakTemp: peakPoint.tempAnomaly,
    peakYear: peakPoint.year,
    temp2100: point2100.tempAnomaly,
    co2_2100: point2100.co2Ppm,
    seaLevel2100: point2100.seaLevelCm,
    netZeroYear,
    budgetRemainingGt,
    budgetExhaustionYear,
    radarAxes,
  };
}

export const TIPPING_BIOMES: TippingBiome[] = [
  {
    id: 'arctic',
    name: 'Arctic Permafrost & Sea Ice',
    regionLabel: 'Circumpolar North',
    coordinates: '68.4° N, 133.7° E',
    mapX: 615,
    mapY: 78,
    amplificationFactor: 2.4,
    tippingThresholdC: 1.5,
    criticalThresholdC: 2.1,
    imagePath: '/src/assets/images/biome_arctic_ice_1797255080836.jpg',
    visualType: 'arctic',
    feedbackMechanism:
      'Loss of summer sea ice exposes dark ocean water, lowering regional albedo and accelerating permafrost thaw that releases trapped methane and CO₂.',
    policyLeverage:
      'Rapid methane abatement slows near-term Arctic warming by up to 0.35°C before 2050, preserving high-latitude permafrost carbon.',
  },
  {
    id: 'greenland',
    name: 'Greenland Ice Sheet',
    regionLabel: 'North Atlantic Cryosphere',
    coordinates: '71.7° N, 42.6° W',
    mapX: 378,
    mapY: 72,
    amplificationFactor: 1.95,
    tippingThresholdC: 1.6,
    criticalThresholdC: 2.3,
    imagePath: '/src/assets/images/biome_arctic_ice_1797255080836.jpg',
    visualType: 'glacier',
    feedbackMechanism:
      'Surface elevation-melt feedback: as the ice sheet thins, its surface drops into warmer lower-altitude air layers, locking in multi-meter sea level commitment.',
    policyLeverage:
      'Limiting peak warming below 1.6°C and achieving net-negative drawdown after 2055 keeps melt rates manageable for coastal adaptation.',
  },
  {
    id: 'amoc',
    name: 'Atlantic Overturning (AMOC)',
    regionLabel: 'Subpolar North Atlantic',
    coordinates: '54.0° N, 32.0° W',
    mapX: 405,
    mapY: 132,
    amplificationFactor: 0.72,
    tippingThresholdC: 1.8,
    criticalThresholdC: 2.6,
    visualType: 'ocean',
    feedbackMechanism:
      'Freshwater runoff from Greenland dilutes dense salty water in the North Atlantic, weakening deep convection and shifting tropical monsoon rainfall belts.',
    policyLeverage:
      'Immediate coal phase-out before 2035 reduces cumulative thermal stress on North Atlantic salinity gradients.',
  },
  {
    id: 'amazon',
    name: 'Amazon Basin Carbon Sink',
    regionLabel: 'South American Tropics',
    coordinates: '3.4° S, 62.2° W',
    mapX: 318,
    mapY: 274,
    amplificationFactor: 1.28,
    tippingThresholdC: 1.75,
    criticalThresholdC: 2.4,
    imagePath: '/src/assets/images/biome_amazon_canopy_1797255082342.jpg',
    visualType: 'forest',
    feedbackMechanism:
      'Extended dry-season heat combined with forest fragmentation interrupts internal moisture recycling, risking savanna transition across eastern basins.',
    policyLeverage:
      'Halting primary deforestation and scaling tropical reforestation restores evapotranspiration rainfall loops.',
  },
  {
    id: 'monsoon',
    name: 'Himalayan Glaciers & Monsoon',
    regionLabel: 'High Mountain Asia',
    coordinates: '28.0° N, 86.9° E',
    mapX: 705,
    mapY: 185,
    amplificationFactor: 1.55,
    tippingThresholdC: 1.65,
    criticalThresholdC: 2.25,
    visualType: 'glacier',
    feedbackMechanism:
      'Accelerated Third Pole glacier retreat alters dry-season river baseflow for 1.8 billion residents while intensifying extreme monsoon cloudbursts.',
    policyLeverage:
      'Clean grid transition and black-carbon cuts from coal phase-out directly reduce radiative deposition on Himalayan snowpack.',
  },
  {
    id: 'coral',
    name: 'Indo-Pacific Reef Systems',
    regionLabel: 'Tropical Marine Shelf',
    coordinates: '18.2° S, 147.7° E',
    mapX: 842,
    mapY: 312,
    amplificationFactor: 1.15,
    tippingThresholdC: 1.45,
    criticalThresholdC: 1.9,
    visualType: 'coral',
    feedbackMechanism:
      'Marine heatwaves trigger mass coral bleaching while elevated atmospheric CO₂ lowers ocean aragonite saturation, slowing reef calcification.',
    policyLeverage:
      'Active atmospheric carbon removal below 390 ppm is essential to restore reef carbonate chemistry by late century.',
  },
];

export const SOLUTIONS_CATALOG: SolutionItem[] = [
  {
    id: 'sol-solar-community',
    title: 'Community Solar & Clean Grid Tariff',
    sector: 'Energy',
    annualTonnesPerUnit: 2.4,
    civicMultiplier: 1.4,
    costTier: 'Zero Cost',
    description: 'Enroll household or campus electricity demand in 100% certified wind and utility solar procurement.',
  },
  {
    id: 'sol-heatpump',
    title: 'Electric Heat Pump Retrofit',
    sector: 'Energy',
    annualTonnesPerUnit: 2.9,
    civicMultiplier: 1.15,
    costTier: 'Capital Shift',
    description: 'Replace residential gas furnaces and water heaters with high-COP air-source heat pumps.',
  },
  {
    id: 'sol-transit',
    title: 'Rail, Micro-Mobility & Transit Pass',
    sector: 'Mobility',
    annualTonnesPerUnit: 2.1,
    civicMultiplier: 1.35,
    costTier: 'Low Cost',
    description: 'Replace single-occupancy car commutes with electrified rail, bus corridors, and e-bike trips.',
  },
  {
    id: 'sol-ev-pool',
    title: 'Shared EV Fleet & Flight Reduction',
    sector: 'Mobility',
    annualTonnesPerUnit: 1.9,
    civicMultiplier: 1.25,
    costTier: 'Low Cost',
    description: 'Substitute regional short-haul flights with high-speed rail and coordinate carshare pooling.',
  },
  {
    id: 'sol-plant-rich',
    title: 'Plant-Forward Weekly Nutrition',
    sector: 'Food & Land',
    annualTonnesPerUnit: 1.5,
    civicMultiplier: 1.5,
    costTier: 'Zero Cost',
    description: 'Shift protein sourcing toward legumes, grains, and low-footprint crops to cut agricultural methane.',
  },
  {
    id: 'sol-food-waste',
    title: 'Zero-Landfill Compost & Cold-Chain',
    sector: 'Food & Land',
    annualTonnesPerUnit: 0.9,
    civicMultiplier: 1.3,
    costTier: 'Zero Cost',
    description: 'Eliminate household food spoilage and divert organics from anaerobic landfill methane emission.',
  },
  {
    id: 'sol-watershed',
    title: 'Urban Canopy & Wetland Stewardship',
    sector: 'Food & Land',
    annualTonnesPerUnit: 0.7,
    civicMultiplier: 1.8,
    costTier: 'Zero Cost',
    description: 'Participate in native urban forestry and coastal marsh restoration to buffer heat islands.',
  },
  {
    id: 'sol-green-bank',
    title: 'Fossil-Free Banking & Pension Audit',
    sector: 'Civic Policy',
    annualTonnesPerUnit: 3.2,
    civicMultiplier: 2.1,
    costTier: 'Zero Cost',
    description: 'Move deposits and retirement allocations to institutions funding grid storage and clean infrastructure.',
  },
  {
    id: 'sol-zoning',
    title: 'Municipal Clean Building Code Advocacy',
    sector: 'Civic Policy',
    annualTonnesPerUnit: 2.6,
    civicMultiplier: 2.4,
    costTier: 'Zero Cost',
    description: 'Submit public comment for all-electric new construction and protected protected bike lane networks.',
  },
];

export function getWarmingStatus(tempC: number): {
  glyph: string;
  label: string;
  textClass: string;
  strokeColor: string;
} {
  if (tempC <= 1.55) {
    return {
      glyph: '●',
      label: 'Paris Aligned',
      textClass: 'text-emerald-700',
      strokeColor: '#059669',
    };
  }
  if (tempC <= 1.95) {
    return {
      glyph: '▲',
      label: 'Target Exceeded',
      textClass: 'text-sky-700',
      strokeColor: '#0284C7',
    };
  }
  if (tempC <= 2.45) {
    return {
      glyph: '▲',
      label: 'Elevated Risk',
      textClass: 'text-amber-700',
      strokeColor: '#D97706',
    };
  }
  return {
    glyph: '✖',
    label: 'Critical Warming',
    textClass: 'text-rose-700',
    strokeColor: '#DC2626',
  };
}
