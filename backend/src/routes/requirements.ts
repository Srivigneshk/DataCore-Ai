import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../config/db.js';
import { optionalAuth, requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { validateRequirementCompleteness } from '../services/recommendationEngine.js';

const router = Router();

const requirementSchema = z.object({
  companyName: z.string().min(1),
  industry: z.string().min(1),
  businessType: z.string().min(1),
  contactName: z.string().min(1),
  contactEmail: z.string().email(),
  contactPhone: z.string().optional().default(''),
  projectName: z.string().min(1),
  status: z.enum(['draft', 'incomplete', 'submitted', 'analyzed']).optional().default('submitted'),
  workloads: z.object({
    selected: z.array(z.string()),
    primary: z.string(),
    notes: z.string().optional().default(''),
  }),
  performanceReqs: z.object({
    expectedUsers: z.coerce.number().min(0),
    concurrentWorkloads: z.coerce.number().min(0),
    processingPowerTier: z.string(),
    memoryGb: z.coerce.number().min(0),
    storageTb: z.coerce.number().min(0),
    networkBandwidthGbps: z.coerce.number().min(0),
    expectedUptime: z.string(),
    latencyRequirementMs: z.coerce.number().min(0),
  }),
  infrastructureReqs: z.object({
    dataCenterSize: z.enum(['small', 'medium', 'large']),
    serverFormFactor: z.enum(['Rack', 'Blade', 'Any']),
    deploymentModel: z.enum(['on-premises', 'cloud', 'hybrid']),
    scalabilityHorizon: z.string(),
    maxRackPowerKw: z.coerce.number().min(1),
    coolingAvailable: z.enum(['air', 'liquid', 'both']),
  }),
  budgetReqs: z.object({
    initialBudgetUsd: z.coerce.number().min(0),
    monthlyOperatingUsd: z.coerce.number().min(0),
    preferredVendors: z.array(z.string()),
    expansionBudgetUsd: z.coerce.number().min(0),
    currency: z.enum(['USD', 'INR']).optional().default('USD'),
  }),
});

router.get('/', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const db = getDb();
    const isAdmin = req.user!.role === 'admin';
    const query = isAdmin
      ? `SELECT cr.*, c.company_name, c.industry, c.business_type, c.contact_name, c.contact_email, c.contact_phone
         FROM customer_requirements cr
         LEFT JOIN customers c ON c.id = cr.customer_id
         ORDER BY cr.updated_at DESC`
      : `SELECT cr.*, c.company_name, c.industry, c.business_type, c.contact_name, c.contact_email, c.contact_phone
         FROM customer_requirements cr
         LEFT JOIN customers c ON c.id = cr.customer_id
         WHERE cr.user_id = $1
         ORDER BY cr.updated_at DESC`;

    const result = isAdmin ? await db.query(query) : await db.query(query, [req.user!.id]);
    res.json({ requirements: result.rows });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const db = getDb();
    const id = parseInt(String(req.params.id), 10);
    const result = await db.query(
      `SELECT cr.*, c.company_name, c.industry, c.business_type, c.contact_name, c.contact_email, c.contact_phone
       FROM customer_requirements cr
       LEFT JOIN customers c ON c.id = cr.customer_id
       WHERE cr.id = $1`,
      [id]
    );
    const row = result.rows[0];
    if (!row) {
      res.status(404).json({ error: 'Requirement not found.' });
      return;
    }
    if (req.user!.role !== 'admin' && row.user_id !== req.user!.id) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    res.json({ requirement: row });
  } catch (err) {
    next(err);
  }
});

router.post('/', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = requirementSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid requirement payload', details: parsed.error.flatten() });
      return;
    }
    const data = parsed.data;
    const db = getDb();
    const userId = req.user?.id ?? null;

    const missing = validateRequirementCompleteness(data);
    const finalStatus = data.status === 'draft' ? 'draft' : missing.length > 0 ? 'incomplete' : data.status;

    const custRes = await db.query<{ id: number }>(
      `INSERT INTO customers (user_id, company_name, industry, business_type, contact_name, contact_email, contact_phone)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
      [userId, data.companyName, data.industry, data.businessType, data.contactName, data.contactEmail, data.contactPhone]
    );

    const reqRes = await db.query(
      `INSERT INTO customer_requirements (
        customer_id, user_id, project_name, status, workloads, performance_reqs, infrastructure_reqs, budget_reqs, missing_fields
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [
        custRes.rows[0].id,
        userId,
        data.projectName,
        finalStatus,
        JSON.stringify(data.workloads),
        JSON.stringify(data.performanceReqs),
        JSON.stringify(data.infrastructureReqs),
        JSON.stringify(data.budgetReqs),
        JSON.stringify(missing),
      ]
    );

    res.status(201).json({
      requirement: reqRes.rows[0],
      missingQuestions: missing,
    });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const db = getDb();
    const id = parseInt(String(req.params.id), 10);
    const existingRes = await db.query('SELECT * FROM customer_requirements WHERE id = $1', [id]);
    const existing = existingRes.rows[0];
    if (!existing) {
      res.status(404).json({ error: 'Requirement not found.' });
      return;
    }
    if (req.user!.role !== 'admin' && existing.user_id !== req.user!.id) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }

    const parsed = requirementSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid requirement payload', details: parsed.error.flatten() });
      return;
    }
    const data = parsed.data;
    const missing = validateRequirementCompleteness(data);
    const finalStatus = data.status === 'draft' ? 'draft' : missing.length > 0 ? 'incomplete' : data.status;

    if (existing.customer_id) {
      await db.query(
        `UPDATE customers SET company_name=$1, industry=$2, business_type=$3, contact_name=$4, contact_email=$5, contact_phone=$6 WHERE id=$7`,
        [data.companyName, data.industry, data.businessType, data.contactName, data.contactEmail, data.contactPhone, existing.customer_id]
      );
    }

    const updated = await db.query(
      `UPDATE customer_requirements
       SET project_name=$1, status=$2, workloads=$3, performance_reqs=$4, infrastructure_reqs=$5, budget_reqs=$6, missing_fields=$7, updated_at=CURRENT_TIMESTAMP
       WHERE id=$8 RETURNING *`,
      [
        data.projectName,
        finalStatus,
        JSON.stringify(data.workloads),
        JSON.stringify(data.performanceReqs),
        JSON.stringify(data.infrastructureReqs),
        JSON.stringify(data.budgetReqs),
        JSON.stringify(missing),
        id,
      ]
    );

    res.json({ requirement: updated.rows[0], missingQuestions: missing });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const db = getDb();
    const id = parseInt(String(req.params.id), 10);
    const existingRes = await db.query('SELECT user_id FROM customer_requirements WHERE id = $1', [id]);
    const existing = existingRes.rows[0];
    if (!existing) {
      res.status(404).json({ error: 'Requirement not found.' });
      return;
    }
    if (req.user!.role !== 'admin' && existing.user_id !== req.user!.id) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    await db.query('DELETE FROM customer_requirements WHERE id = $1', [id]);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

export default router;
