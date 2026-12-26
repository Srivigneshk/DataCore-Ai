import { Router } from 'express';
import { getDb } from '../config/db.js';
import { getHardwareMediaCatalog } from '../services/mediaService.js';

const router = Router();

router.get('/catalog', async (_req, res, next) => {
  try {
    const db = getDb();
    const [processors, gpus, servers, components, benchmarks, compatibility] = await Promise.all([
      db.query(
        `SELECT p.*, hp.unit_price, hp.price_type, hp.supplier_name, hp.effective_date
         FROM processors p
         LEFT JOIN hardware_prices hp ON hp.hardware_type = 'processor' AND hp.hardware_id = p.id
         ORDER BY p.perf_score_est DESC`
      ),
      db.query(
        `SELECT g.*, hp.unit_price, hp.price_type, hp.supplier_name, hp.effective_date
         FROM gpus g
         LEFT JOIN hardware_prices hp ON hp.hardware_type = 'gpu' AND hp.hardware_id = g.id
         ORDER BY g.ai_suitability_score DESC`
      ),
      db.query('SELECT * FROM servers ORDER BY max_gpus DESC, base_chassis_usd ASC'),
      db.query('SELECT * FROM additional_components ORDER BY category ASC, unit_price_usd ASC'),
      db.query('SELECT * FROM benchmark_records ORDER BY id ASC'),
      db.query(
        `SELECT c.*, s.model AS server_model, p.model AS processor_model, g.model AS gpu_model
         FROM compatibility_info c
         JOIN servers s ON s.id = c.server_id
         JOIN processors p ON p.id = c.processor_id
         LEFT JOIN gpus g ON g.id = c.gpu_id
         ORDER BY c.id ASC`
      ),
    ]);

    res.json({
      processors: processors.rows,
      gpus: gpus.rows,
      servers: servers.rows,
      components: components.rows,
      benchmarks: benchmarks.rows,
      compatibility: compatibility.rows,
      media: getHardwareMediaCatalog(),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/compare', async (req, res, next) => {
  try {
    const db = getDb();
    const cpuIdsParam = String(req.query.cpuIds || '');
    const gpuIdsParam = String(req.query.gpuIds || '');

    const cpuIds = cpuIdsParam
      .split(',')
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !Number.isNaN(n));
    const gpuIds = gpuIdsParam
      .split(',')
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !Number.isNaN(n));

    const procsRes = await db.query(
      `SELECT p.*, hp.unit_price, hp.price_type
       FROM processors p
       LEFT JOIN hardware_prices hp ON hp.hardware_type = 'processor' AND hp.hardware_id = p.id`
    );
    const gpusRes = await db.query(
      `SELECT g.*, hp.unit_price, hp.price_type
       FROM gpus g
       LEFT JOIN hardware_prices hp ON hp.hardware_type = 'gpu' AND hp.hardware_id = g.id`
    );
    const benchRes = await db.query('SELECT * FROM benchmark_records');

    const selectedCpus = (cpuIds.length > 0 ? procsRes.rows.filter((r) => cpuIds.includes(r.id)) : procsRes.rows).map(
      (p) => {
        const price = Number(p.unit_price ?? 0);
        const perfPerWatt = Number((Number(p.perf_score_est) / Math.max(1, Number(p.tdp_watts))).toFixed(3));
        const bench = benchRes.rows.find((b) => b.hardware_type === 'processor' && b.hardware_id === p.id);
        const costPerWorkload = bench && price > 0 ? Number((price / Number(bench.metric_value)).toFixed(2)) : null;
        return {
          ...p,
          perfPerWatt,
          benchmark: bench ?? null,
          estimatedCostPerWorkloadUnit: costPerWorkload,
        };
      }
    );

    const selectedGpus = (gpuIds.length > 0 ? gpusRes.rows.filter((r) => gpuIds.includes(r.id)) : gpusRes.rows).map(
      (g) => {
        const price = Number(g.unit_price ?? 0);
        const fp8PerWatt = Number((Number(g.fp8_tflops) / Math.max(1, Number(g.tdp_watts))).toFixed(2));
        const bench = benchRes.rows.find((b) => b.hardware_type === 'gpu' && b.hardware_id === g.id);
        const costPerPflopsFp8 = Number(g.fp8_tflops) > 0 && price > 0 ? Number((price / (Number(g.fp8_tflops) / 1000)).toFixed(0)) : null;
        return {
          ...g,
          fp8PerWatt,
          benchmark: bench ?? null,
          estimatedCostPerPflopsFp8Usd: costPerPflopsFp8,
        };
      }
    );

    res.json({ processors: selectedCpus, gpus: selectedGpus });
  } catch (err) {
    next(err);
  }
});

export default router;
