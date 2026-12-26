import type { DbClient } from '../config/db.js';
import { calculateInfrastructureCost, type CostBreakdown } from './costCalculator.js';

export interface RequirementPayload {
  projectName?: string;
  companyName?: string;
  industry?: string;
  businessType?: string;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  workloads: {
    selected: string[];
    primary: string;
    notes?: string;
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

export interface ProcessorRow {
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
}

export interface GpuRow {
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
}

export interface ServerRow {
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

export interface AdditionalComponentRow {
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
    classification: 'verified_spec' | 'ai_explanation';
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

export function validateRequirementCompleteness(req: RequirementPayload): string[] {
  const questions: string[] = [];
  if (!req.workloads?.selected || req.workloads.selected.length === 0) {
    questions.push('Which primary workloads will this infrastructure run (e.g., AI/ML training, Database Management, Cloud Virtualization, HPC)?');
  }
  if (!req.performanceReqs?.memoryGb || req.performanceReqs.memoryGb <= 0) {
    questions.push('What is your target total system memory (RAM) capacity in GB/TB for concurrent workloads?');
  }
  if (!req.performanceReqs?.storageTb || req.performanceReqs.storageTb <= 0) {
    questions.push('How much usable NVMe/SSD and archival HDD storage capacity (in TB) do you require?');
  }
  if (!req.budgetReqs?.initialBudgetUsd || req.budgetReqs.initialBudgetUsd <= 0) {
    questions.push('What is your approximate initial hardware investment budget (in USD or INR)?');
  }
  if (!req.infrastructureReqs?.coolingAvailable) {
    questions.push('Does your facility support standard air cooling only, or is direct liquid cooling (DLC) available for high-TDP accelerators?');
  }
  return questions;
}

function needsGpuAcceleration(workloads: string[], primary: string, processingTier: string): boolean {
  const gpuWorkloads = [
    'Artificial Intelligence and Machine Learning',
    'Video Rendering',
    'High-Performance Computing',
  ];
  if (gpuWorkloads.includes(primary)) return true;
  if (workloads.some((w) => gpuWorkloads.includes(w))) return true;
  if (processingTier.toLowerCase().includes('gpu') || processingTier.toLowerCase().includes('ai')) return true;
  return false;
}

function matchesPreferredVendor(vendor: string, preferredVendors: string[]): boolean {
  if (!preferredVendors || preferredVendors.length === 0) return true;
  if (preferredVendors.some((v) => v.toLowerCase().includes('no preference') || v.toLowerCase() === 'any')) return true;
  return preferredVendors.some((v) => vendor.toLowerCase().includes(v.toLowerCase()));
}

function pickProcessorForTier(
  processors: ProcessorRow[],
  tier: 'budget' | 'balanced' | 'high_performance',
  req: RequirementPayload,
  gpuRequired: boolean
): ProcessorRow {
  const workloads = req.workloads.selected;
  const preferred = req.budgetReqs.preferredVendors || [];
  const budget = req.budgetReqs.initialBudgetUsd || 100000;

  const scored = processors.map((p) => {
    let score = Number(p.perf_score_est);
    const price = Number(p.unit_price ?? 5000);
    const tags = Array.isArray(p.workload_tags) ? p.workload_tags : [];

    // Workload alignment
    const overlap = workloads.filter((w) => tags.includes(w)).length;
    score += overlap * 10;

    // PCIe lanes matter heavily for GPU nodes
    if (gpuRequired && p.pcie_lanes >= 128) score += 12;
    if (gpuRequired && p.pcie_lanes < 96) score -= 8;

    // Vendor preference bonus (soft preference, never excludes valid options if pool is small)
    if (matchesPreferredVendor(p.vendor, preferred)) score += 15;

    // Tier-specific scoring
    if (tier === 'budget') {
      // Favor performance per dollar & lower TDP
      const perfPerDollar = (Number(p.perf_score_est) / Math.max(500, price)) * 1000;
      score += perfPerDollar * 1.8;
      if (price > budget * 0.25) score -= 25;
      if (p.tdp_watts <= 330) score += 10;
    } else if (tier === 'balanced') {
      // Balance core density, memory speed, power efficiency, and mid-upper price
      const perfPerWatt = Number(p.perf_score_est) / Math.max(100, p.tdp_watts);
      score += perfPerWatt * 45;
      if (p.cores >= 32 && p.cores <= 128) score += 14;
      if (price > 12000 && budget < 150000) score -= 12;
    } else {
      // High performance: prioritize maximum cores, L3 cache, memory bandwidth
      score += Number(p.cores) * 0.15 + Number(p.l3_cache_mb) * 0.04;
      if (p.max_memory_speed_mts >= 6400) score += 10;
    }

    return { proc: p, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0].proc;
}

function pickGpuForTier(
  gpus: GpuRow[],
  tier: 'budget' | 'balanced' | 'high_performance',
  req: RequirementPayload
): GpuRow | null {
  const cooling = req.infrastructureReqs.coolingAvailable || 'air';
  const budget = req.budgetReqs.initialBudgetUsd || 100000;
  const preferred = req.budgetReqs.preferredVendors || [];
  const workloads = req.workloads.selected;
  const isAiHeavy = workloads.includes('Artificial Intelligence and Machine Learning') || req.workloads.primary.includes('Artificial Intelligence');

  const scored = gpus.map((g) => {
    let score = Number(g.ai_suitability_score);
    const price = Number(g.unit_price ?? 15000);
    const tags = Array.isArray(g.workload_tags) ? g.workload_tags : [];
    const overlap = workloads.filter((w) => tags.includes(w)).length;
    score += overlap * 8;

    if (matchesPreferredVendor(g.vendor, preferred)) score += 12;

    // Cooling & Power constraints: 1000W SXM6/OAM GPUs require liquid or heavy rack power
    const isExtremePower = g.tdp_watts >= 1000 || g.form_factor === 'SXM6';
    if (cooling === 'air' && isExtremePower) {
      score -= tier === 'high_performance' ? 10 : 40;
    }
    if ((req.infrastructureReqs.maxRackPowerKw || 40) < 25 && g.tdp_watts >= 700) {
      score -= 22;
    }

    if (tier === 'budget') {
      // PCIe cards (L40S, RTX PRO 6000) or cost-efficient options
      if (g.form_factor.includes('PCIe')) score += 28;
      if (price > Math.max(25000, budget * 0.45)) score -= 45;
      score += (Number(g.memory_gb) / Math.max(1000, price)) * 3000;
    } else if (tier === 'balanced') {
      if (budget < 120000 && g.form_factor.includes('PCIe')) score += 24;
      else if (g.model.includes('MI300X') || g.model.includes('H100') || g.model.includes('RTX PRO')) score += 18;
      const fp8PerDollar = (Number(g.fp8_tflops) / Math.max(1000, price)) * 150;
      score += fp8PerDollar;
    } else {
      // High performance: HBM3e, NVLink, highest FP8/FP4/VRAM
      score += Number(g.memory_gb) * 0.15 + Number(g.memory_bandwidth_tbps) * 4;
      if (isAiHeavy && Number(g.fp8_tflops) >= 2000) score += 20;
    }

    return { gpu: g, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.gpu ?? null;
}

function pickServerForHardware(
  servers: ServerRow[],
  proc: ProcessorRow,
  gpu: GpuRow | null,
  req: RequirementPayload
): ServerRow {
  const prefForm = req.infrastructureReqs.serverFormFactor;
  const gpuForm = gpu?.form_factor ?? 'PCIe';

  const scored = servers.map((s) => {
    let score = 50;
    if (prefForm !== 'Any' && s.form_factor.toLowerCase() === prefForm.toLowerCase()) {
      score += 20;
    }
    if (s.socket_type.includes(proc.socket) || proc.socket.includes('MGX')) {
      score += 20;
    }
    if (gpu) {
      if (gpuForm.includes('SXM6') && s.supported_gpu_form_factor.includes('SXM6')) score += 45;
      else if ((gpuForm.includes('SXM5') || gpuForm.includes('OAM')) && (s.supported_gpu_form_factor.includes('SXM5') || s.supported_gpu_form_factor.includes('OAM'))) score += 40;
      else if (gpuForm.includes('PCIe') && s.supported_gpu_form_factor.includes('PCIe')) score += 35;
      else score -= 30;
    } else if (s.rack_units <= 2) {
      score += 18;
    }
    return { server: s, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0].server;
}

function buildOption(
  tierKey: 'budget' | 'balanced' | 'high_performance',
  req: RequirementPayload,
  processors: ProcessorRow[],
  gpus: GpuRow[],
  servers: ServerRow[],
  components: AdditionalComponentRow[]
): RecommendedOption {
  const gpuRequired = needsGpuAcceleration(
    req.workloads.selected,
    req.workloads.primary,
    req.performanceReqs.processingPowerTier
  );

  const proc = pickProcessorForTier(processors, tierKey, req, gpuRequired);
  const gpu = gpuRequired ? pickGpuForTier(gpus, tierKey, req) : null;
  const server = pickServerForHardware(servers, proc, gpu, req);

  const budgetUsd = Math.max(15000, req.budgetReqs.initialBudgetUsd || 100000);
  const sizeMultiplier = req.infrastructureReqs.dataCenterSize === 'large' ? 4 : req.infrastructureReqs.dataCenterSize === 'medium' ? 2 : 1;

  let serverCount = 1;
  let gpusPerServer = 0;

  if (gpu) {
    const gpuPrice = Number(gpu.unit_price ?? 15000);
    if (tierKey === 'budget') {
      gpusPerServer = Math.min(server.max_gpus, gpu.form_factor.includes('PCIe') ? 2 : 4);
      serverCount = Math.max(1, Math.min(sizeMultiplier, Math.floor(budgetUsd / Math.max(18000, gpusPerServer * gpuPrice + 12000))));
    } else if (tierKey === 'balanced') {
      gpusPerServer = Math.min(server.max_gpus, gpu.form_factor.includes('PCIe') ? 4 : 8);
      serverCount = Math.max(1, Math.min(sizeMultiplier * 2, Math.max(1, Math.round(budgetUsd / Math.max(35000, gpusPerServer * gpuPrice + 22000)))));
    } else {
      gpusPerServer = Math.min(server.max_gpus, 8);
      serverCount = Math.max(sizeMultiplier, Math.min(8, Math.max(1, Math.ceil((budgetUsd * 1.35) / Math.max(80000, gpusPerServer * gpuPrice + 45000)))));
    }
  } else {
    if (tierKey === 'budget') serverCount = Math.max(1, sizeMultiplier);
    else if (tierKey === 'balanced') serverCount = Math.max(2, sizeMultiplier * 2);
    else serverCount = Math.max(3, sizeMultiplier * 3);
  }

  // RAM sizing from customer requirement
  const targetRamGb = Math.max(256, req.performanceReqs.memoryGb || 512);
  const perServerTargetRamGb = Math.max(128, Math.ceil(targetRamGb / serverCount));
  const useMrdimm = tierKey === 'high_performance' && proc.memory_type.includes('MRDIMM');
  const ramComp = components.find((c) => c.category === 'ram' && (useMrdimm ? c.model.includes('MRDIMM') : c.model.includes('64GB'))) ??
    components.find((c) => c.category === 'ram')!;
  const ramModuleGb = Number(ramComp.specs?.capacity_gb ?? 64);
  const ramModulesPerServer = Math.max(8, Math.ceil(perServerTargetRamGb / ramModuleGb));
  const ramCapacityTotalGb = serverCount * ramModulesPerServer * ramModuleGb;

  // Storage sizing (NVMe hot tier + optional HDD warm/archival tier)
  const targetStorageTb = Math.max(10, req.performanceReqs.storageTb || 30);
  const nvmeComp = components.find((c) => c.category === 'nvme_ssd' && (tierKey === 'budget' ? c.model.includes('3.84TB') : c.model.includes('7.68TB'))) ??
    components.find((c) => c.category === 'nvme_ssd')!;
  const hddComp = components.find((c) => c.category === 'hdd')!;
  const nvmeTbPerDrive = Number(nvmeComp.specs?.capacity_tb ?? 3.84);
  const hddTbPerDrive = Number(hddComp.specs?.capacity_tb ?? 24);

  const nvmeShare = tierKey === 'high_performance' ? 0.8 : 0.5;
  const nvmePerServer = Math.max(2, Math.ceil((targetStorageTb * nvmeShare) / (serverCount * nvmeTbPerDrive)));
  const hddPerServer = targetStorageTb > 20 ? Math.max(1, Math.ceil((targetStorageTb * (1 - nvmeShare)) / (serverCount * hddTbPerDrive))) : 0;
  const storageCapacityTotalTb = Number((serverCount * (nvmePerServer * nvmeTbPerDrive + hddPerServer * hddTbPerDrive)).toFixed(1));

  // Networking (NICs & Switch)
  const needs400G = tierKey === 'high_performance' || (req.performanceReqs.networkBandwidthGbps >= 200);
  const nicComp = components.find((c) => c.category === 'nic' && (needs400G ? c.model.includes('400GbE') : c.model.includes('100GbE'))) ??
    components.find((c) => c.category === 'nic')!;
  const switchComp = components.find((c) => c.category === 'switch' && (needs400G && gpu ? c.model.includes('InfiniBand') : c.model.includes('Arista'))) ??
    components.find((c) => c.category === 'switch')!;
  const nicPerServer = gpu && gpusPerServer >= 4 ? 2 : 1;
  const switchCount = serverCount >= 2 || tierKey !== 'budget' ? (req.performanceReqs.expectedUptime === '99.999%' ? 2 : 1) : 0;

  // Cooling & PSU
  const needsDlc = (gpu && gpu.tdp_watts >= 1000) || (tierKey === 'high_performance' && req.infrastructureReqs.coolingAvailable !== 'air');
  const coolingComp = components.find((c) => c.category === 'cooling' && (needsDlc ? c.model.includes('Liquid') : c.model.includes('InRow'))) ??
    components.find((c) => c.category === 'cooling')!;
  const psuComp = components.find((c) => c.category === 'psu')!;
  const motherboardComp = components.find((c) => c.category === 'motherboard' && (proc.socket === 'SP5' ? c.model.includes('SP5') : c.model.includes('LGA'))) ??
    components.find((c) => c.category === 'motherboard')!;

  const cpusPerServer = server.max_cpus;
  const cpuUnitPriceUsd = Number(proc.unit_price ?? 5000);
  const gpuUnitPriceUsd = gpu ? Number(gpu.unit_price ?? 15000) : 0;

  const costBreakdown = calculateInfrastructureCost({
    serverCount,
    cpusPerServer,
    cpuUnitPriceUsd,
    cpuTdpWatts: proc.tdp_watts,
    gpusPerServer,
    gpuUnitPriceUsd,
    gpuTdpWatts: gpu ? gpu.tdp_watts : 0,
    ramModulesPerServer,
    ramUnitPriceUsd: Number(ramComp.unit_price_usd),
    ramCapacityPerModuleGb: ramModuleGb,
    nvmePerServer,
    nvmeUnitPriceUsd: Number(nvmeComp.unit_price_usd),
    nvmeCapacityPerDriveTb: nvmeTbPerDrive,
    hddPerServer,
    hddUnitPriceUsd: Number(hddComp.unit_price_usd),
    hddCapacityPerDriveTb: hddTbPerDrive,
    serverChassisPriceUsd: Number(server.base_chassis_usd),
    rackUnitsPerServer: server.rack_units,
    nicPerServer,
    nicUnitPriceUsd: Number(nicComp.unit_price_usd),
    switchCount,
    switchUnitPriceUsd: Number(switchComp.unit_price_usd),
    coolingUnitCount: tierKey === 'budget' && serverCount === 1 ? 0 : 1,
    coolingUnitPriceUsd: Number(coolingComp.unit_price_usd),
    coolingPowerWatts: coolingComp.power_watts,
    psuCount: serverCount * 2,
    psuUnitPriceUsd: Number(psuComp.unit_price_usd),
    pue: needsDlc ? 1.15 : 1.34,
  });

  const totalInitial = costBreakdown.componentTotalsUsd.totalInitialInvestment;
  const budgetDeltaPct = Number((((totalInitial - budgetUsd) / budgetUsd) * 100).toFixed(1));

  const tierLabels = {
    budget: {
      tierLabel: 'Option A – Budget Optimized',
      tagline: 'Minimizes initial CAPEX with proven PCIe/high-efficiency silicon while meeting baseline SLA targets.',
    },
    balanced: {
      tierLabel: 'Option B – Balanced Performance',
      tagline: 'Optimal performance-to-cost ratio, strong memory bandwidth, and seamless multi-node expansion.',
    },
    high_performance: {
      tierLabel: 'Option C – High Performance',
      tagline: 'Flagship enterprise silicon engineered for maximum throughput, ultra-low latency, and multi-year headroom.',
    },
  }[tierKey];

  const advantages: string[] = [
    `${proc.cores * cpusPerServer * serverCount} total physical CPU cores across ${serverCount} node(s) with ${proc.pcie_lanes} PCIe 5.0 lanes per socket.`,
    gpu
      ? `${gpusPerServer * serverCount}x ${gpu.model} delivers ${gpu.memory_gb * gpusPerServer * serverCount} GB aggregate VRAM and ${(gpu.fp8_tflops * gpusPerServer * serverCount).toLocaleString()} TFLOPS FP8.`
      : `Pure CPU-optimized topology avoids unneeded GPU CAPEX and keeps rack power under ${costBreakdown.powerAndCooling.itLoadKw} kW.`,
    `Includes ${ramCapacityTotalGb} GB ECC DDR5 and ${storageCapacityTotalTb} TB tiered NVMe/HDD storage.`,
  ];

  const limitations: string[] = [];
  if (budgetDeltaPct > 15) {
    limitations.push(`Initial investment exceeds stated target budget by ${budgetDeltaPct}% — consider phased node deployment or Option A/B.`);
  }
  if (gpu && gpu.tdp_watts >= 1000 && req.infrastructureReqs.coolingAvailable === 'air') {
    limitations.push(`Selected ${gpu.model} (${gpu.tdp_watts}W TDP) requires direct-to-chip liquid cooling (DLC) or high-CFM containment; verify facility readiness.`);
  }
  if (tierKey === 'budget' && gpu && gpu.form_factor.includes('PCIe')) {
    limitations.push('PCIe GPU topology lacks NVLink coherent memory pooling; best suited for data-parallel training, fine-tuning, and inference rather than 405B+ model pretraining.');
  }
  if (limitations.length === 0) {
    limitations.push('Requires standard 208V/415V 3-phase PDU provisioning and dual-TOR switch redundancy for production SLA.');
  }

  const scalabilityScore = tierKey === 'high_performance' ? 96 : tierKey === 'balanced' ? 88 : 74;

  return {
    tierKey,
    tierLabel: tierLabels.tierLabel,
    tagline: tierLabels.tagline,
    serverCount,
    processor: {
      id: proc.id,
      model: proc.model,
      vendor: proc.vendor,
      cores: proc.cores,
      threads: proc.threads,
      tdpWatts: proc.tdp_watts,
      unitPriceUsd: cpuUnitPriceUsd,
      priceType: proc.price_type ?? 'official_rcp',
      quantityTotal: serverCount * cpusPerServer,
      sourceName: proc.source_name,
      verifiedDate: proc.verified_date,
      classification: 'verified_spec',
      whyRecommended: `Selected for ${req.workloads.primary}: ${proc.cores} cores (${proc.threads} threads), ${proc.l3_cache_mb} MB L3 cache, and ${proc.pcie_lanes} ${proc.pcie_gen} lanes prevent I/O and host-to-device bottlenecks at ${proc.tdp_watts}W TDP.`,
    },
    gpu: gpu
      ? {
          id: gpu.id,
          model: gpu.model,
          vendor: gpu.vendor,
          memoryGb: gpu.memory_gb,
          memoryType: gpu.memory_type,
          fp8Tflops: Number(gpu.fp8_tflops),
          tdpWatts: gpu.tdp_watts,
          unitPriceUsd: gpuUnitPriceUsd,
          priceType: gpu.price_type ?? 'market_estimate',
          quantityTotal: serverCount * gpusPerServer,
          sourceName: gpu.source_name,
          verifiedDate: gpu.verified_date,
          whyRecommended: `Chosen for ${req.workloads.primary}: ${gpu.memory_gb} GB ${gpu.memory_type} (${gpu.memory_bandwidth_tbps} TB/s) fits large model weights and batches cleanly with ${gpu.interconnect} scaling.`,
        }
      : null,
    server: {
      id: server.id,
      model: server.model,
      vendor: server.vendor,
      formFactor: server.form_factor,
      rackUnits: server.rack_units,
      basePriceUsd: Number(server.base_chassis_usd),
      coolingType: server.cooling_type,
      whyRecommended: `Validated ${server.form_factor} platform (${server.rack_units}U) supporting ${server.max_cpus} sockets, ${server.max_gpus}x ${server.supported_gpu_form_factor} accelerators, and ${server.psu_watts_redundant}W redundant power.`,
    },
    additionalHardware: {
      motherboard: motherboardComp.model,
      ramConfiguration: `${ramModulesPerServer}x ${ramModuleGb}GB ECC DDR5 per server (${proc.memory_channels}-channel balanced)`,
      ramCapacityTotalGb,
      storageConfiguration: `${nvmePerServer}x ${nvmeComp.model} + ${hddPerServer > 0 ? `${hddPerServer}x ${hddComp.model}` : 'All-Flash NVMe'} per server`,
      storageCapacityTotalTb,
      nicConfiguration: `${nicPerServer}x ${nicComp.model} per server`,
      fabricSwitch: switchCount > 0 ? `${switchCount}x ${switchComp.model}` : 'Existing Top-of-Rack 25GbE/100GbE Switch Uplinks',
      psuSystem: `${serverCount * 2}x ${psuComp.model} (N+1 Redundant)`,
      coolingSolution: tierKey === 'budget' && serverCount === 1 ? 'Existing Data Center Hot/Cold Aisle Containment' : coolingComp.model,
    },
    metrics: {
      estimatedPowerKw: costBreakdown.powerAndCooling.totalFacilityKw,
      estimatedMonthlyElectricityUsd: costBreakdown.powerAndCooling.estimatedMonthlyElectricityUsd,
      estimatedHardwareCostUsd: costBreakdown.componentTotalsUsd.hardwareSubtotal,
      estimatedTotalInitialUsd: totalInitial,
      estimatedTotalInitialInr: costBreakdown.totalsInr.totalInitialInvestmentInr,
      budgetDeltaPct,
      scalabilityScore,
      scalabilitySummary:
        tierKey === 'high_performance'
          ? 'Rack-scale InfiniBand/Spectrum-X leaf-spine ready; scales linearly to 64+ GPUs without re-architecting.'
          : tierKey === 'balanced'
          ? '2-4x horizontal node expansion ready via PCIe Gen5 / 400GbE fabric; preserves initial chassis investment.'
          : 'Supports vertical GPU population (empty PCIe slots) and 2x node clustering within standard 20-30kW racks.',
    },
    costBreakdown,
    advantages,
    limitations,
    aiWorkloadExplanation: `For ${req.workloads.selected.join(', ')} serving ~${req.performanceReqs.expectedUsers.toLocaleString()} users (${req.performanceReqs.concurrentWorkloads} concurrent workloads) at ${req.performanceReqs.expectedUptime} uptime, ${tierLabels.tierLabel} pairs ${proc.model}${gpu ? ` + ${gpu.model}` : ''} inside ${server.model} to balance compute density, memory bandwidth, and ${req.infrastructureReqs.coolingAvailable} thermal envelope.`,
  };
}

export async function generateInfrastructureAnalysis(db: DbClient, req: RequirementPayload): Promise<AnalysisResult> {
  const clarifyingQuestions = validateRequirementCompleteness(req);

  const procsRes = await db.query<ProcessorRow>(
    `SELECT p.*, hp.unit_price, hp.price_type
     FROM processors p
     LEFT JOIN hardware_prices hp ON hp.hardware_type = 'processor' AND hp.hardware_id = p.id
     ORDER BY p.perf_score_est DESC`
  );
  const gpusRes = await db.query<GpuRow>(
    `SELECT g.*, hp.unit_price, hp.price_type
     FROM gpus g
     LEFT JOIN hardware_prices hp ON hp.hardware_type = 'gpu' AND hp.hardware_id = g.id
     ORDER BY g.ai_suitability_score DESC`
  );
  const serversRes = await db.query<ServerRow>('SELECT * FROM servers ORDER BY max_gpus DESC, base_chassis_usd ASC');
  const compRes = await db.query<AdditionalComponentRow>('SELECT * FROM additional_components ORDER BY id ASC');

  const processors = procsRes.rows;
  const gpus = gpusRes.rows;
  const servers = serversRes.rows;
  const components = compRes.rows;

  const optionBudget = buildOption('budget', req, processors, gpus, servers, components);
  const optionBalanced = buildOption('balanced', req, processors, gpus, servers, components);
  const optionHighPerf = buildOption('high_performance', req, processors, gpus, servers, components);

  const reasoningSummary =
    `Evaluated ${processors.length} verified processors, ${gpus.length} accelerators, and ${servers.length} enterprise servers against ` +
    `${req.workloads.selected.join(', ')} (${req.infrastructureReqs.dataCenterSize} ${req.infrastructureReqs.deploymentModel} footprint, ` +
    `target budget $${(req.budgetReqs.initialBudgetUsd || 0).toLocaleString()}). Hardware specs reflect verified datasheet records (2026-12-22); ` +
    `cost and monthly power totals are transparent engineering estimates.`;

  return {
    completenessStatus: clarifyingQuestions.length > 0 ? 'incomplete' : 'complete',
    clarifyingQuestions,
    optionBudget,
    optionBalanced,
    optionHighPerf,
    reasoningSummary,
  };
}
