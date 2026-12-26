import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../config/db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

router.get('/analytics', async (_req, res, next) => {
  try {
    const db = getDb();
    const [reqsRes, recsRes, procsRes, gpusRes, enqRes, usersRes] = await Promise.all([
      db.query('SELECT id, project_name, status, workloads, budget_reqs, created_at FROM customer_requirements ORDER BY created_at DESC'),
      db.query('SELECT id, option_balanced, created_at FROM ai_recommendations ORDER BY created_at DESC'),
      db.query('SELECT id, model, vendor FROM processors'),
      db.query('SELECT id, model, vendor FROM gpus'),
      db.query('SELECT id, status FROM consultation_enquiries'),
      db.query('SELECT id FROM users'),
    ]);

    const workloadCounts: Record<string, number> = {};
    const budgets: Array<{ project: string; budgetUsd: number }> = [];

    for (const r of reqsRes.rows) {
      const wList: string[] = r.workloads?.selected ?? [];
      for (const w of wList) {
        workloadCounts[w] = (workloadCounts[w] || 0) + 1;
      }
      const bUsd = Number(r.budget_reqs?.initialBudgetUsd ?? 0);
      if (bUsd > 0) {
        budgets.push({ project: r.project_name, budgetUsd: bUsd });
      }
    }

    const hardwarePopularity: Record<string, number> = {};
    for (const rec of recsRes.rows) {
      const cpuModel = rec.option_balanced?.processor?.model;
      const gpuModel = rec.option_balanced?.gpu?.model;
      if (cpuModel) hardwarePopularity[cpuModel] = (hardwarePopularity[cpuModel] || 0) + 1;
      if (gpuModel) hardwarePopularity[gpuModel] = (hardwarePopularity[gpuModel] || 0) + 1;
    }

    const totalBudgetUsd = budgets.reduce((sum, b) => sum + b.budgetUsd, 0);
    const avgBudgetUsd = budgets.length > 0 ? Math.round(totalBudgetUsd / budgets.length) : 0;

    res.json({
      summary: {
        totalRequirements: reqsRes.rows.length,
        totalRecommendations: recsRes.rows.length,
        totalProcessors: procsRes.rows.length,
        totalGpus: gpusRes.rows.length,
        totalEnquiries: enqRes.rows.length,
        pendingEnquiries: enqRes.rows.filter((e) => e.status === 'pending').length,
        totalUsers: usersRes.rows.length,
        avgProjectBudgetUsd: avgBudgetUsd,
      },
      workloadDistribution: Object.entries(workloadCounts).map(([name, count]) => ({ name, count })),
      popularHardware: Object.entries(hardwarePopularity).map(([name, count]) => ({ name, count })),
      projectBudgets: budgets,
    });
  } catch (err) {
    next(err);
  }
});

// Processors CRUD
const procSchema = z.object({
  vendor: z.string().min(1),
  model: z.string().min(1),
  family: z.string().min(1),
  architecture: z.string().min(1),
  socket: z.string().min(1),
  cores: z.coerce.number().int().min(1),
  threads: z.coerce.number().int().min(1),
  base_clock_ghz: z.coerce.number().positive(),
  boost_clock_ghz: z.coerce.number().positive(),
  l3_cache_mb: z.coerce.number().int().min(1),
  memory_type: z.string().min(1),
  memory_channels: z.coerce.number().int().min(1),
  max_memory_speed_mts: z.coerce.number().int().min(1000),
  max_memory_tb: z.coerce.number().positive(),
  pcie_gen: z.string().default('PCIe 5.0'),
  pcie_lanes: z.coerce.number().int().min(16),
  tdp_watts: z.coerce.number().int().min(50),
  perf_score_est: z.coerce.number().int().min(1).max(100),
  workload_tags: z.array(z.string()).default(['Enterprise Applications']),
  availability: z.string().default('In Stock'),
  source_name: z.string().min(1),
  source_url: z.string().default('https://www.intel.com'),
  verified_date: z.string().default('2026-12-22'),
  unit_price: z.coerce.number().min(0).default(5000),
  price_type: z.enum(['official_rcp', 'market_estimate', 'oem_quote']).default('official_rcp'),
});

router.post('/processors', async (req, res, next) => {
  try {
    const parsed = procSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid processor data', details: parsed.error.flatten() });
      return;
    }
    const p = parsed.data;
    const db = getDb();
    const ins = await db.query(
      `INSERT INTO processors (
        vendor, model, family, architecture, socket, cores, threads,
        base_clock_ghz, boost_clock_ghz, l3_cache_mb, memory_type, memory_channels,
        max_memory_speed_mts, max_memory_tb, pcie_gen, pcie_lanes, tdp_watts,
        perf_score_est, workload_tags, availability, source_name, source_url, verified_date
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23) RETURNING *`,
      [
        p.vendor, p.model, p.family, p.architecture, p.socket, p.cores, p.threads,
        p.base_clock_ghz, p.boost_clock_ghz, p.l3_cache_mb, p.memory_type, p.memory_channels,
        p.max_memory_speed_mts, p.max_memory_tb, p.pcie_gen, p.pcie_lanes, p.tdp_watts,
        p.perf_score_est, JSON.stringify(p.workload_tags), p.availability,
        p.source_name, p.source_url, p.verified_date,
      ]
    );
    await db.query(
      `INSERT INTO hardware_prices (hardware_type, hardware_id, supplier_name, region, currency, unit_price, price_type, availability, effective_date)
       VALUES ('processor', $1, $2, 'Global', 'USD', $3, $4, $5, $6)`,
      [ins.rows[0].id, `${p.vendor} Direct`, p.unit_price, p.price_type, p.availability, p.verified_date]
    );
    res.status(201).json({ processor: { ...ins.rows[0], unit_price: p.unit_price, price_type: p.price_type } });
  } catch (err) {
    next(err);
  }
});

router.put('/processors/:id', async (req, res, next) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const parsed = procSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid processor update', details: parsed.error.flatten() });
      return;
    }
    const d = parsed.data;
    const db = getDb();
    const existingRes = await db.query('SELECT * FROM processors WHERE id = $1', [id]);
    const ex = existingRes.rows[0];
    if (!ex) {
      res.status(404).json({ error: 'Processor not found.' });
      return;
    }
    const updated = await db.query(
      `UPDATE processors SET
        vendor=$1, model=$2, family=$3, architecture=$4, socket=$5, cores=$6, threads=$7,
        base_clock_ghz=$8, boost_clock_ghz=$9, l3_cache_mb=$10, memory_type=$11,
        memory_channels=$12, max_memory_speed_mts=$13, max_memory_tb=$14, pcie_gen=$15,
        pcie_lanes=$16, tdp_watts=$17, perf_score_est=$18, workload_tags=$19,
        availability=$20, source_name=$21, source_url=$22, verified_date=$23, updated_at=CURRENT_TIMESTAMP
       WHERE id=$24 RETURNING *`,
      [
        d.vendor ?? ex.vendor, d.model ?? ex.model, d.family ?? ex.family, d.architecture ?? ex.architecture,
        d.socket ?? ex.socket, d.cores ?? ex.cores, d.threads ?? ex.threads,
        d.base_clock_ghz ?? ex.base_clock_ghz, d.boost_clock_ghz ?? ex.boost_clock_ghz,
        d.l3_cache_mb ?? ex.l3_cache_mb, d.memory_type ?? ex.memory_type,
        d.memory_channels ?? ex.memory_channels, d.max_memory_speed_mts ?? ex.max_memory_speed_mts,
        d.max_memory_tb ?? ex.max_memory_tb, d.pcie_gen ?? ex.pcie_gen,
        d.pcie_lanes ?? ex.pcie_lanes, d.tdp_watts ?? ex.tdp_watts,
        d.perf_score_est ?? ex.perf_score_est,
        JSON.stringify(d.workload_tags ?? ex.workload_tags),
        d.availability ?? ex.availability, d.source_name ?? ex.source_name,
        d.source_url ?? ex.source_url, d.verified_date ?? ex.verified_date, id,
      ]
    );
    if (d.unit_price !== undefined) {
      await db.query(
        `UPDATE hardware_prices SET unit_price=$1, price_type=COALESCE($2, price_type)
         WHERE hardware_type='processor' AND hardware_id=$3`,
        [d.unit_price, d.price_type ?? null, id]
      );
    }
    res.json({ processor: updated.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete('/processors/:id', async (req, res, next) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const db = getDb();
    await db.query(`DELETE FROM hardware_prices WHERE hardware_type='processor' AND hardware_id=$1`, [id]);
    await db.query('DELETE FROM processors WHERE id=$1', [id]);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// GPUs CRUD
const gpuSchema = z.object({
  vendor: z.string().min(1),
  model: z.string().min(1),
  architecture: z.string().min(1),
  form_factor: z.string().min(1),
  memory_gb: z.coerce.number().int().min(1),
  memory_type: z.string().min(1),
  memory_bandwidth_tbps: z.coerce.number().positive(),
  fp8_tflops: z.coerce.number().min(0).default(0),
  fp16_tflops: z.coerce.number().min(0).default(0),
  fp4_tflops: z.coerce.number().min(0).default(0),
  fp64_tflops: z.coerce.number().min(0).default(0),
  tdp_watts: z.coerce.number().int().min(50),
  interconnect: z.string().default('PCIe Gen5 x16'),
  max_multi_gpu: z.coerce.number().int().min(1).default(8),
  ai_suitability_score: z.coerce.number().int().min(1).max(100),
  workload_tags: z.array(z.string()).default(['Artificial Intelligence and Machine Learning']),
  availability: z.string().default('Available'),
  source_name: z.string().min(1),
  source_url: z.string().default('https://www.nvidia.com'),
  verified_date: z.string().default('2026-12-22'),
  unit_price: z.coerce.number().min(0).default(15000),
  price_type: z.enum(['official_rcp', 'market_estimate', 'oem_quote']).default('market_estimate'),
});

router.post('/gpus', async (req, res, next) => {
  try {
    const parsed = gpuSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid GPU data', details: parsed.error.flatten() });
      return;
    }
    const g = parsed.data;
    const db = getDb();
    const ins = await db.query(
      `INSERT INTO gpus (
        vendor, model, architecture, form_factor, memory_gb, memory_type,
        memory_bandwidth_tbps, fp8_tflops, fp16_tflops, fp4_tflops, fp64_tflops,
        tdp_watts, interconnect, max_multi_gpu, ai_suitability_score, workload_tags,
        availability, source_name, source_url, verified_date
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20) RETURNING *`,
      [
        g.vendor, g.model, g.architecture, g.form_factor, g.memory_gb, g.memory_type,
        g.memory_bandwidth_tbps, g.fp8_tflops, g.fp16_tflops, g.fp4_tflops, g.fp64_tflops,
        g.tdp_watts, g.interconnect, g.max_multi_gpu, g.ai_suitability_score,
        JSON.stringify(g.workload_tags), g.availability, g.source_name, g.source_url, g.verified_date,
      ]
    );
    await db.query(
      `INSERT INTO hardware_prices (hardware_type, hardware_id, supplier_name, region, currency, unit_price, price_type, availability, effective_date)
       VALUES ('gpu', $1, $2, 'Global', 'USD', $3, $4, $5, $6)`,
      [ins.rows[0].id, `${g.vendor} Partner`, g.unit_price, g.price_type, g.availability, g.verified_date]
    );
    res.status(201).json({ gpu: { ...ins.rows[0], unit_price: g.unit_price, price_type: g.price_type } });
  } catch (err) {
    next(err);
  }
});

router.put('/gpus/:id', async (req, res, next) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const parsed = gpuSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid GPU update', details: parsed.error.flatten() });
      return;
    }
    const d = parsed.data;
    const db = getDb();
    const existingRes = await db.query('SELECT * FROM gpus WHERE id = $1', [id]);
    const ex = existingRes.rows[0];
    if (!ex) {
      res.status(404).json({ error: 'GPU not found.' });
      return;
    }
    const updated = await db.query(
      `UPDATE gpus SET
        vendor=$1, model=$2, architecture=$3, form_factor=$4, memory_gb=$5, memory_type=$6,
        memory_bandwidth_tbps=$7, fp8_tflops=$8, fp16_tflops=$9, fp4_tflops=$10, fp64_tflops=$11,
        tdp_watts=$12, interconnect=$13, max_multi_gpu=$14, ai_suitability_score=$15,
        workload_tags=$16, availability=$17, source_name=$18, source_url=$19, verified_date=$20, updated_at=CURRENT_TIMESTAMP
       WHERE id=$21 RETURNING *`,
      [
        d.vendor ?? ex.vendor, d.model ?? ex.model, d.architecture ?? ex.architecture,
        d.form_factor ?? ex.form_factor, d.memory_gb ?? ex.memory_gb, d.memory_type ?? ex.memory_type,
        d.memory_bandwidth_tbps ?? ex.memory_bandwidth_tbps, d.fp8_tflops ?? ex.fp8_tflops,
        d.fp16_tflops ?? ex.fp16_tflops, d.fp4_tflops ?? ex.fp4_tflops, d.fp64_tflops ?? ex.fp64_tflops,
        d.tdp_watts ?? ex.tdp_watts, d.interconnect ?? ex.interconnect, d.max_multi_gpu ?? ex.max_multi_gpu,
        d.ai_suitability_score ?? ex.ai_suitability_score,
        JSON.stringify(d.workload_tags ?? ex.workload_tags),
        d.availability ?? ex.availability, d.source_name ?? ex.source_name,
        d.source_url ?? ex.source_url, d.verified_date ?? ex.verified_date, id,
      ]
    );
    if (d.unit_price !== undefined) {
      await db.query(
        `UPDATE hardware_prices SET unit_price=$1, price_type=COALESCE($2, price_type)
         WHERE hardware_type='gpu' AND hardware_id=$3`,
        [d.unit_price, d.price_type ?? null, id]
      );
    }
    res.json({ gpu: updated.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete('/gpus/:id', async (req, res, next) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const db = getDb();
    await db.query(`DELETE FROM hardware_prices WHERE hardware_type='gpu' AND hardware_id=$1`, [id]);
    await db.query('DELETE FROM gpus WHERE id=$1', [id]);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// Servers CRUD
const serverSchema = z.object({
  vendor: z.string().min(1),
  model: z.string().min(1),
  form_factor: z.enum(['Rack', 'Blade', 'Modular']).default('Rack'),
  rack_units: z.coerce.number().int().min(1),
  socket_type: z.string().min(1),
  max_cpus: z.coerce.number().int().min(1).default(2),
  max_gpus: z.coerce.number().int().min(0).default(4),
  supported_gpu_form_factor: z.string().default('PCIe Gen5'),
  max_ram_tb: z.coerce.number().positive().default(4),
  drive_bays: z.string().default('8x NVMe U.3'),
  network_slots: z.string().default('2x OCP 3.0'),
  psu_watts_redundant: z.coerce.number().int().min(800).default(3000),
  cooling_type: z.string().default('Air Cooled'),
  base_chassis_usd: z.coerce.number().min(500),
  availability: z.string().default('In Stock'),
  source_name: z.string().default('OEM Spec Sheet'),
  verified_date: z.string().default('2026-12-22'),
});

router.post('/servers', async (req, res, next) => {
  try {
    const parsed = serverSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid server payload', details: parsed.error.flatten() });
      return;
    }
    const s = parsed.data;
    const db = getDb();
    const ins = await db.query(
      `INSERT INTO servers (
        vendor, model, form_factor, rack_units, socket_type, max_cpus, max_gpus,
        supported_gpu_form_factor, max_ram_tb, drive_bays, network_slots,
        psu_watts_redundant, cooling_type, base_chassis_usd, availability, source_name, verified_date
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) RETURNING *`,
      [
        s.vendor, s.model, s.form_factor, s.rack_units, s.socket_type, s.max_cpus, s.max_gpus,
        s.supported_gpu_form_factor, s.max_ram_tb, s.drive_bays, s.network_slots,
        s.psu_watts_redundant, s.cooling_type, s.base_chassis_usd, s.availability, s.source_name, s.verified_date,
      ]
    );
    res.status(201).json({ server: ins.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.put('/servers/:id', async (req, res, next) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const parsed = serverSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid server update', details: parsed.error.flatten() });
      return;
    }
    const d = parsed.data;
    const db = getDb();
    const exRes = await db.query('SELECT * FROM servers WHERE id = $1', [id]);
    const ex = exRes.rows[0];
    if (!ex) {
      res.status(404).json({ error: 'Server not found.' });
      return;
    }
    const updated = await db.query(
      `UPDATE servers SET
        vendor=$1, model=$2, form_factor=$3, rack_units=$4, socket_type=$5, max_cpus=$6, max_gpus=$7,
        supported_gpu_form_factor=$8, max_ram_tb=$9, drive_bays=$10, network_slots=$11,
        psu_watts_redundant=$12, cooling_type=$13, base_chassis_usd=$14, availability=$15,
        source_name=$16, verified_date=$17, updated_at=CURRENT_TIMESTAMP
       WHERE id=$18 RETURNING *`,
      [
        d.vendor ?? ex.vendor, d.model ?? ex.model, d.form_factor ?? ex.form_factor,
        d.rack_units ?? ex.rack_units, d.socket_type ?? ex.socket_type, d.max_cpus ?? ex.max_cpus,
        d.max_gpus ?? ex.max_gpus, d.supported_gpu_form_factor ?? ex.supported_gpu_form_factor,
        d.max_ram_tb ?? ex.max_ram_tb, d.drive_bays ?? ex.drive_bays, d.network_slots ?? ex.network_slots,
        d.psu_watts_redundant ?? ex.psu_watts_redundant, d.cooling_type ?? ex.cooling_type,
        d.base_chassis_usd ?? ex.base_chassis_usd, d.availability ?? ex.availability,
        d.source_name ?? ex.source_name, d.verified_date ?? ex.verified_date, id,
      ]
    );
    res.json({ server: updated.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete('/servers/:id', async (req, res, next) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const db = getDb();
    await db.query('DELETE FROM servers WHERE id=$1', [id]);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// Prices & Suppliers
router.get('/prices', async (_req, res, next) => {
  try {
    const db = getDb();
    const result = await db.query('SELECT * FROM hardware_prices ORDER BY id ASC');
    res.json({ prices: result.rows });
  } catch (err) {
    next(err);
  }
});

router.put('/prices/:id', async (req, res, next) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const db = getDb();
    const { supplier_name, unit_price, price_type, availability } = req.body;
    const result = await db.query(
      `UPDATE hardware_prices SET
        supplier_name = COALESCE($1, supplier_name),
        unit_price = COALESCE($2, unit_price),
        price_type = COALESCE($3, price_type),
        availability = COALESCE($4, availability),
        effective_date = '2026-12-22'
       WHERE id = $5 RETURNING *`,
      [supplier_name ?? null, unit_price ?? null, price_type ?? null, availability ?? null, id]
    );
    res.json({ price: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

// Benchmarks CRUD
router.post('/benchmarks', async (req, res, next) => {
  try {
    const db = getDb();
    const b = req.body;
    const ins = await db.query(
      `INSERT INTO benchmark_records (hardware_type, hardware_id, suite_name, workload_name, metric_name, metric_value, metric_unit, system_config, source_name, source_url, verified_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [b.hardware_type, b.hardware_id, b.suite_name, b.workload_name, b.metric_name, b.metric_value, b.metric_unit, b.system_config, b.source_name, b.source_url || 'https://mlcommons.org', b.verified_date || '2026-12-22']
    );
    res.status(201).json({ benchmark: ins.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete('/benchmarks/:id', async (req, res, next) => {
  try {
    const db = getDb();
    await db.query('DELETE FROM benchmark_records WHERE id = $1', [parseInt(String(req.params.id), 10)]);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// Enquiries, Customer Requirements & Recommendations review
router.get('/enquiries', async (_req, res, next) => {
  try {
    const db = getDb();
    const result = await db.query('SELECT * FROM consultation_enquiries ORDER BY created_at DESC');
    res.json({ enquiries: result.rows });
  } catch (err) {
    next(err);
  }
});

router.put('/enquiries/:id', async (req, res, next) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const { status, admin_notes } = req.body;
    const db = getDb();
    const result = await db.query(
      `UPDATE consultation_enquiries SET status = COALESCE($1, status), admin_notes = COALESCE($2, admin_notes), updated_at = CURRENT_TIMESTAMP WHERE id = $3 RETURNING *`,
      [status ?? null, admin_notes ?? null, id]
    );
    res.json({ enquiry: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.get('/requirements', async (_req, res, next) => {
  try {
    const db = getDb();
    const result = await db.query(
      `SELECT cr.*, c.company_name, c.industry, c.contact_name, c.contact_email
       FROM customer_requirements cr
       LEFT JOIN customers c ON c.id = cr.customer_id
       ORDER BY cr.updated_at DESC`
    );
    res.json({ requirements: result.rows });
  } catch (err) {
    next(err);
  }
});

router.get('/recommendations', async (_req, res, next) => {
  try {
    const db = getDb();
    const result = await db.query(
      `SELECT r.*, cr.project_name, c.company_name
       FROM ai_recommendations r
       JOIN customer_requirements cr ON cr.id = r.requirement_id
       LEFT JOIN customers c ON c.id = cr.customer_id
       ORDER BY r.created_at DESC`
    );
    res.json({ recommendations: result.rows });
  } catch (err) {
    next(err);
  }
});

export default router;
