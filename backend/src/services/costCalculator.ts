import { env } from '../config/env.js';

export interface CostCalculatorInput {
  serverCount: number;
  cpusPerServer: number;
  cpuUnitPriceUsd: number;
  cpuTdpWatts: number;
  gpusPerServer: number;
  gpuUnitPriceUsd: number;
  gpuTdpWatts: number;
  ramModulesPerServer: number;
  ramUnitPriceUsd: number;
  ramCapacityPerModuleGb: number;
  nvmePerServer: number;
  nvmeUnitPriceUsd: number;
  nvmeCapacityPerDriveTb: number;
  hddPerServer: number;
  hddUnitPriceUsd: number;
  hddCapacityPerDriveTb: number;
  serverChassisPriceUsd: number;
  rackUnitsPerServer: number;
  nicPerServer: number;
  nicUnitPriceUsd: number;
  switchCount: number;
  switchUnitPriceUsd: number;
  coolingUnitCount: number;
  coolingUnitPriceUsd: number;
  coolingPowerWatts: number;
  psuCount: number;
  psuUnitPriceUsd: number;
  installationPct?: number;
  annualMaintenancePct?: number;
  electricityRateUsdPerKwh?: number;
  pue?: number;
  utilizationFactor?: number;
  expansionGrowthPct?: number;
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

export function calculateInfrastructureCost(input: CostCalculatorInput): CostBreakdown {
  const servers = Math.max(1, input.serverCount);
  const totalCpus = servers * Math.max(1, input.cpusPerServer);
  const totalGpus = servers * Math.max(0, input.gpusPerServer);
  const totalRamModules = servers * Math.max(1, input.ramModulesPerServer);
  const totalNvme = servers * Math.max(0, input.nvmePerServer);
  const totalHdd = servers * Math.max(0, input.hddPerServer);
  const totalNics = servers * Math.max(1, input.nicPerServer);

  const cpus = totalCpus * input.cpuUnitPriceUsd;
  const gpus = totalGpus * input.gpuUnitPriceUsd;
  const ram = totalRamModules * input.ramUnitPriceUsd;
  const nvmeStorage = totalNvme * input.nvmeUnitPriceUsd;
  const hddStorage = totalHdd * input.hddUnitPriceUsd;
  const serversChassis = servers * input.serverChassisPriceUsd;
  const networking = totalNics * input.nicUnitPriceUsd + Math.max(0, input.switchCount) * input.switchUnitPriceUsd;
  const cooling = Math.max(0, input.coolingUnitCount) * input.coolingUnitPriceUsd;
  const powerInfrastructure = Math.max(0, input.psuCount) * input.psuUnitPriceUsd;

  const hardwareSubtotal =
    cpus + gpus + ram + nvmeStorage + hddStorage + serversChassis + networking + cooling + powerInfrastructure;

  const installRate = input.installationPct ?? 0.06;
  const maintRate = input.annualMaintenancePct ?? 0.08;
  const installation = Math.round(hardwareSubtotal * installRate);
  const totalInitialInvestment = Math.round(hardwareSubtotal + installation);

  // Power calculations (IT load + PUE)
  const perServerRamWatts = input.ramModulesPerServer * 10;
  const perServerStorageWatts = input.nvmePerServer * 20 + input.hddPerServer * 9;
  const perServerNetworkWatts = input.nicPerServer * 25;
  const perServerBaseBoardWatts = 65;

  const itLoadWatts =
    totalCpus * input.cpuTdpWatts +
    totalGpus * input.gpuTdpWatts +
    servers * (perServerRamWatts + perServerStorageWatts + perServerNetworkWatts + perServerBaseBoardWatts) +
    Math.max(0, input.switchCount) * 1100;

  const utilization = input.utilizationFactor ?? 0.72;
  const pue = input.pue ?? 1.32;
  const itLoadKw = Number((itLoadWatts / 1000).toFixed(2));
  const totalFacilityKw = Number(((itLoadKw * utilization * pue) + (input.coolingUnitCount * input.coolingPowerWatts) / 1000).toFixed(2));
  const monthlyKwh = Math.round(totalFacilityKw * 730);
  const elecRate = input.electricityRateUsdPerKwh ?? 0.12;
  const estimatedMonthlyElectricityUsd = Math.round(monthlyKwh * elecRate);

  const monthlyMaintenanceUsd = Math.round((hardwareSubtotal * maintRate) / 12);
  const estimatedMonthlyOperatingUsd = estimatedMonthlyElectricityUsd + monthlyMaintenanceUsd;

  const costPerServerUsd = Math.round(totalInitialInvestment / servers);
  const totalRackUnits = servers * Math.max(1, input.rackUnitsPerServer) + Math.max(1, input.switchCount) * 1;
  // Standard 42U rack usable space ~36U or power-capped at ~25kW per rack
  const racksByUnits = Math.ceil(totalRackUnits / 36);
  const racksByPower = Math.max(1, Math.ceil(itLoadKw / 28));
  const estimatedRacksRequired = Math.max(1, racksByUnits, racksByPower);
  const costPerRackUsd = Math.round(totalInitialInvestment / estimatedRacksRequired);

  const expansionGrowthPct = input.expansionGrowthPct ?? 0.35;
  const futureExpansionEstimateUsd = Math.round(hardwareSubtotal * expansionGrowthPct);

  const rate = env.USD_TO_INR_RATE;

  return {
    currencyRateInr: rate,
    componentTotalsUsd: {
      cpus: Math.round(cpus),
      gpus: Math.round(gpus),
      ram: Math.round(ram),
      nvmeStorage: Math.round(nvmeStorage),
      hddStorage: Math.round(hddStorage),
      serversChassis: Math.round(serversChassis),
      networking: Math.round(networking),
      cooling: Math.round(cooling),
      powerInfrastructure: Math.round(powerInfrastructure),
      hardwareSubtotal: Math.round(hardwareSubtotal),
      installation,
      totalInitialInvestment,
    },
    powerAndCooling: {
      itLoadWatts: Math.round(itLoadWatts),
      itLoadKw,
      pue,
      totalFacilityKw,
      monthlyKwh,
      estimatedMonthlyElectricityUsd,
    },
    operatingAndUnitMetrics: {
      monthlyMaintenanceUsd,
      estimatedMonthlyOperatingUsd,
      costPerServerUsd,
      estimatedRacksRequired,
      costPerRackUsd,
      futureExpansionEstimateUsd,
    },
    totalsInr: {
      totalInitialInvestmentInr: Math.round(totalInitialInvestment * rate),
      estimatedMonthlyElectricityInr: Math.round(estimatedMonthlyElectricityUsd * rate),
      estimatedMonthlyOperatingInr: Math.round(estimatedMonthlyOperatingUsd * rate),
      costPerServerInr: Math.round(costPerServerUsd * rate),
      costPerRackInr: Math.round(costPerRackUsd * rate),
      futureExpansionEstimateInr: Math.round(futureExpansionEstimateUsd * rate),
    },
    formulas: {
      hardwareSubtotal: 'CPUs + GPUs + RAM + NVMe + HDD + Server Chassis + Networking + Cooling + Power',
      installation: `Hardware Subtotal × ${(installRate * 100).toFixed(1)}% (rack mounting, cabling, burn-in)`,
      monthlyElectricity: `(${itLoadKw} kW IT × ${utilization} Avg Load × ${pue} PUE + Cooling) × 730 hrs × $${elecRate}/kWh`,
      monthlyOperating: `Monthly Electricity + (Hardware Subtotal × ${(maintRate * 100).toFixed(1)}% Annual Support / 12)`,
      racksRequired: `max(ceil(${totalRackUnits}U / 36U usable), ceil(${itLoadKw} kW / 28 kW rack envelope))`,
    },
  };
}
