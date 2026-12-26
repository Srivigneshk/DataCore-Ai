export interface User {
  id: number;
  email: string;
  fullName: string;
  role: 'customer' | 'admin';
}

export interface Processor {
  id: number;
  vendor: string;
  model: string;
  family: string;
  architecture: string;
  socket: string;
  cores: number;
  threads: number;
  base_clock_ghz: number;
  boost_clock_ghz: number;
  l3_cache_mb: number;
  memory_type: string;
  memory_channels: number;
  max_memory_speed_mts: number;
  max_memory_tb: number;
  pcie_gen: string;
  pcie_lanes: number;
  tdp_watts: number;
  perf_score_est: number;
  workload_tags: string[];
  availability: string;
  source_name: string;
  source_url: string;
  verified_date: string;
  unit_price?: number;
  price_type?: string;
  perfPerWatt?: number;
  estimatedCostPerWorkloadUnit?: number | null;
  benchmark?: BenchmarkRecord | null;
}

export interface Gpu {
  id: number;
  vendor: string;
  model: string;
  architecture: string;
  form_factor: string;
  memory_gb: number;
  memory_type: string;
  memory_bandwidth_tbps: number;
  fp8_tflops: number;
  fp16_tflops: number;
  fp4_tflops: number;
  fp64_tflops: number;
  tdp_watts: number;
  interconnect: string;
  max_multi_gpu: number;
  ai_suitability_score: number;
  workload_tags: string[];
  availability: string;
  source_name: string;
  source_url: string;
  verified_date: string;
  unit_price?: number;
  price_type?: string;
  fp8PerWatt?: number;
  estimatedCostPerPflopsFp8Usd?: number | null;
  benchmark?: BenchmarkRecord | null;
}

export interface ServerPlatform {
  id: number;
  vendor: string;
  model: string;
  form_factor: string;
  rack_units: number;
  socket_type: string;
  max_cpus: number;
  max_gpus: number;
  supported_gpu_form_factor: string;
  max_ram_tb: number;
  drive_bays: string;
  network_slots: string;
  psu_watts_redundant: number;
  cooling_type: string;
  base_chassis_usd: number;
  availability: string;
  source_name: string;
  verified_date: string;
}

export interface AdditionalComponent {
  id: number;
  category: string;
  vendor: string;
  model: string;
  specs: Record<string, any>;
  power_watts: number;
  unit_price_usd: number;
  source_name: string;
  verified_date: string;
}

export interface BenchmarkRecord {
  id: number;
  hardware_type: string;
  hardware_id: number;
  suite_name: string;
  workload_name: string;
  metric_name: string;
  metric_value: number;
  metric_unit: string;
  system_config: string;
  source_name: string;
  source_url: string;
  verified_date: string;
}

export interface CostBreakdown {
  currencyRateInr: number;
  componentTotalsUsd: {
    cpus: number;
    gpus: number;
    ram: number;
    nvmeStorage: number;
    hddStorage: number;
    serversChassis: number;
    networking: number;
    cooling: number;
    powerInfrastructure: number;
    hardwareSubtotal: number;
    installation: number;
    totalInitialInvestment: number;
  };
  powerAndCooling: {
    itLoadWatts: number;
    itLoadKw: number;
    pue: number;
    totalFacilityKw: number;
    monthlyKwh: number;
    estimatedMonthlyElectricityUsd: number;
  };
  operatingAndUnitMetrics: {
    monthlyMaintenanceUsd: number;
    estimatedMonthlyOperatingUsd: number;
    costPerServerUsd: number;
    estimatedRacksRequired: number;
    costPerRackUsd: number;
    futureExpansionEstimateUsd: number;
  };
  totalsInr: {
    totalInitialInvestmentInr: number;
    estimatedMonthlyElectricityInr: number;
    estimatedMonthlyOperatingInr: number;
    costPerServerInr: number;
    costPerRackInr: number;
    futureExpansionEstimateInr: number;
  };
  formulas: Record<string, string>;
}

export interface RecommendedOption {
  tierKey: 'budget' | 'balanced' | 'high_performance';
  tierLabel: string;
  tagline: string;
  serverCount: number;
  processor: {
    id: number;
    model: string;
    vendor: string;
    cores: number;
    threads: number;
    tdpWatts: number;
    unitPriceUsd: number;
    priceType: string;
    quantityTotal: number;
    sourceName: string;
    verifiedDate: string;
    whyRecommended: string;
  };
  gpu: {
    id: number;
    model: string;
    vendor: string;
    memoryGb: number;
    memoryType: string;
    fp8Tflops: number;
    tdpWatts: number;
    unitPriceUsd: number;
    priceType: string;
    quantityTotal: number;
    sourceName: string;
    verifiedDate: string;
    whyRecommended: string;
  } | null;
  server: {
    id: number;
    model: string;
    vendor: string;
    formFactor: string;
    rackUnits: number;
    basePriceUsd: number;
    coolingType: string;
    whyRecommended: string;
  };
  additionalHardware: {
    motherboard: string;
    ramConfiguration: string;
    ramCapacityTotalGb: number;
    storageConfiguration: string;
    storageCapacityTotalTb: number;
    nicConfiguration: string;
    fabricSwitch: string;
    psuSystem: string;
    coolingSolution: string;
  };
  metrics: {
    estimatedPowerKw: number;
    estimatedMonthlyElectricityUsd: number;
    estimatedHardwareCostUsd: number;
    estimatedTotalInitialUsd: number;
    estimatedTotalInitialInr: number;
    budgetDeltaPct: number;
    scalabilityScore: number;
    scalabilitySummary: string;
  };
  costBreakdown: CostBreakdown;
  advantages: string[];
  limitations: string[];
  aiWorkloadExplanation: string;
}

export interface AnalysisResult {
  completenessStatus: 'complete' | 'incomplete';
  clarifyingQuestions: string[];
  optionBudget: RecommendedOption;
  optionBalanced: RecommendedOption;
  optionHighPerf: RecommendedOption;
  reasoningSummary: string;
}

export interface RequirementInput {
  companyName: string;
  industry: string;
  businessType: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  projectName: string;
  status?: 'draft' | 'incomplete' | 'submitted' | 'analyzed';
  workloads: {
    selected: string[];
    primary: string;
    notes: string;
  };
  performanceReqs: {
    expectedUsers: number;
    concurrentWorkloads: number;
    processingPowerTier: string;
    memoryGb: number;
    storageTb: number;
    networkBandwidthGbps: number;
    expectedUptime: string;
    latencyRequirementMs: number;
  };
  infrastructureReqs: {
    dataCenterSize: 'small' | 'medium' | 'large';
    serverFormFactor: 'Rack' | 'Blade' | 'Any';
    deploymentModel: 'on-premises' | 'cloud' | 'hybrid';
    scalabilityHorizon: string;
    maxRackPowerKw: number;
    coolingAvailable: 'air' | 'liquid' | 'both';
  };
  budgetReqs: {
    initialBudgetUsd: number;
    monthlyOperatingUsd: number;
    preferredVendors: string[];
    expansionBudgetUsd: number;
    currency?: 'USD' | 'INR';
  };
}
