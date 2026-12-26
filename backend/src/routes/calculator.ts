import { Router } from 'express';
import { z } from 'zod';
import { calculateInfrastructureCost } from '../services/costCalculator.js';

const router = Router();

const calcSchema = z.object({
  serverCount: z.coerce.number().min(1).max(500),
  cpusPerServer: z.coerce.number().min(1).max(4),
  cpuUnitPriceUsd: z.coerce.number().min(0),
  cpuTdpWatts: z.coerce.number().min(0),
  gpusPerServer: z.coerce.number().min(0).max(16),
  gpuUnitPriceUsd: z.coerce.number().min(0),
  gpuTdpWatts: z.coerce.number().min(0),
  ramModulesPerServer: z.coerce.number().min(1).max(64),
  ramUnitPriceUsd: z.coerce.number().min(0),
  ramCapacityPerModuleGb: z.coerce.number().min(8),
  nvmePerServer: z.coerce.number().min(0).max(32),
  nvmeUnitPriceUsd: z.coerce.number().min(0),
  nvmeCapacityPerDriveTb: z.coerce.number().min(0),
  hddPerServer: z.coerce.number().min(0).max(64),
  hddUnitPriceUsd: z.coerce.number().min(0),
  hddCapacityPerDriveTb: z.coerce.number().min(0),
  serverChassisPriceUsd: z.coerce.number().min(0),
  rackUnitsPerServer: z.coerce.number().min(1).max(12),
  nicPerServer: z.coerce.number().min(1).max(8),
  nicUnitPriceUsd: z.coerce.number().min(0),
  switchCount: z.coerce.number().min(0).max(32),
  switchUnitPriceUsd: z.coerce.number().min(0),
  coolingUnitCount: z.coerce.number().min(0).max(32),
  coolingUnitPriceUsd: z.coerce.number().min(0),
  coolingPowerWatts: z.coerce.number().min(0),
  psuCount: z.coerce.number().min(0).max(1000),
  psuUnitPriceUsd: z.coerce.number().min(0),
  installationPct: z.coerce.number().min(0).max(0.5).optional(),
  annualMaintenancePct: z.coerce.number().min(0).max(0.5).optional(),
  electricityRateUsdPerKwh: z.coerce.number().min(0.01).max(1).optional(),
  pue: z.coerce.number().min(1.05).max(2.5).optional(),
  utilizationFactor: z.coerce.number().min(0.1).max(1).optional(),
  expansionGrowthPct: z.coerce.number().min(0).max(3).optional(),
});

router.post('/estimate', (req, res) => {
  const parsed = calcSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid calculator inputs', details: parsed.error.flatten() });
    return;
  }
  const result = calculateInfrastructureCost(parsed.data);
  res.json({ calculation: result });
});

export default router;
