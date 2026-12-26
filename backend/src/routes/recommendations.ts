import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../config/db.js';
import { optionalAuth, requireAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { generateInfrastructureAnalysis, type RequirementPayload } from '../services/recommendationEngine.js';
import { generateProposalPdfBuffer } from '../services/pdfService.js';
import { sendEmailNotification } from '../services/emailService.js';

const router = Router();

router.post('/analyze', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const db = getDb();
    let requirementId: number | null = req.body.requirementId ? Number(req.body.requirementId) : null;
    let payload: RequirementPayload;
    let projectName = req.body.projectName || 'Custom Infrastructure Analysis';
    let companyName = req.body.companyName || 'Enterprise Client';
    let contactEmail = req.body.contactEmail || req.user?.email || 'client@datacore.ai';

    if (requirementId) {
      const reqRes = await db.query(
        `SELECT cr.*, c.company_name, c.industry, c.business_type, c.contact_name, c.contact_email
         FROM customer_requirements cr
         LEFT JOIN customers c ON c.id = cr.customer_id
         WHERE cr.id = $1`,
        [requirementId]
      );
      const row = reqRes.rows[0];
      if (!row) {
        res.status(404).json({ error: 'Requirement record not found.' });
        return;
      }
      projectName = row.project_name;
      companyName = row.company_name || companyName;
      contactEmail = row.contact_email || contactEmail;
      payload = {
        projectName: row.project_name,
        companyName,
        industry: row.industry,
        businessType: row.business_type,
        contactName: row.contact_name,
        contactEmail,
        workloads: row.workloads,
        performanceReqs: row.performance_reqs,
        infrastructureReqs: row.infrastructure_reqs,
        budgetReqs: row.budget_reqs,
      };
    } else {
      payload = req.body as RequirementPayload;
      if (!payload || !payload.workloads || !payload.performanceReqs || !payload.infrastructureReqs || !payload.budgetReqs) {
        res.status(400).json({ error: 'Provide either requirementId or full requirement specification payload.' });
        return;
      }

      const custRes = await db.query<{ id: number }>(
        `INSERT INTO customers (user_id, company_name, industry, business_type, contact_name, contact_email, contact_phone)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
        [
          req.user?.id ?? null,
          payload.companyName || 'Enterprise Client',
          payload.industry || 'Technology',
          payload.businessType || 'Enterprise',
          payload.contactName || req.user?.fullName || 'Client Architect',
          contactEmail,
          payload.contactPhone || '',
        ]
      );

      const insReq = await db.query<{ id: number }>(
        `INSERT INTO customer_requirements (
          customer_id, user_id, project_name, status, workloads, performance_reqs, infrastructure_reqs, budget_reqs
        ) VALUES ($1,$2,$3,'submitted',$4,$5,$6,$7) RETURNING id`,
        [
          custRes.rows[0].id,
          req.user?.id ?? null,
          projectName,
          JSON.stringify(payload.workloads),
          JSON.stringify(payload.performanceReqs),
          JSON.stringify(payload.infrastructureReqs),
          JSON.stringify(payload.budgetReqs),
        ]
      );
      requirementId = insReq.rows[0].id;
    }

    const analysis = await generateInfrastructureAnalysis(db, payload);

    const recRes = await db.query<{ id: number; created_at: string }>(
      `INSERT INTO ai_recommendations (
        requirement_id, user_id, completeness_status, clarifying_questions,
        option_budget, option_balanced, option_high_perf, reasoning_summary
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id, created_at`,
      [
        requirementId,
        req.user?.id ?? null,
        analysis.completenessStatus,
        JSON.stringify(analysis.clarifyingQuestions),
        JSON.stringify(analysis.optionBudget),
        JSON.stringify(analysis.optionBalanced),
        JSON.stringify(analysis.optionHighPerf),
        analysis.reasoningSummary,
      ]
    );

    await db.query(`UPDATE customer_requirements SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`, [
      analysis.completenessStatus === 'incomplete' ? 'incomplete' : 'analyzed',
      requirementId,
    ]);

    res.status(201).json({
      requirementId,
      recommendationId: recRes.rows[0].id,
      projectName,
      companyName,
      contactEmail,
      createdAt: recRes.rows[0].created_at,
      analysis,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const db = getDb();
    const isAdmin = req.user!.role === 'admin';
    const sql = isAdmin
      ? `SELECT r.*, cr.project_name, c.company_name, c.contact_email
         FROM ai_recommendations r
         JOIN customer_requirements cr ON cr.id = r.requirement_id
         LEFT JOIN customers c ON c.id = cr.customer_id
         ORDER BY r.created_at DESC`
      : `SELECT r.*, cr.project_name, c.company_name, c.contact_email
         FROM ai_recommendations r
         JOIN customer_requirements cr ON cr.id = r.requirement_id
         LEFT JOIN customers c ON c.id = cr.customer_id
         WHERE r.user_id = $1 OR cr.user_id = $1
         ORDER BY r.created_at DESC`;

    const result = isAdmin ? await db.query(sql) : await db.query(sql, [req.user!.id]);
    res.json({ recommendations: result.rows });
  } catch (err) {
    next(err);
  }
});

router.get('/saved-configs/list', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const db = getDb();
    const result = await db.query(
      'SELECT * FROM saved_configurations WHERE user_id = $1 ORDER BY created_at DESC',
      [req.user!.id]
    );
    res.json({ savedConfigs: result.rows });
  } catch (err) {
    next(err);
  }
});

router.post('/save-config', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const schema = z.object({
      recommendationId: z.number().nullable().optional(),
      tier: z.enum(['budget', 'balanced', 'high_performance', 'custom']),
      title: z.string().min(2),
      configuration: z.record(z.any()),
      costBreakdown: z.record(z.any()),
      notes: z.string().optional().default(''),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid configuration payload', details: parsed.error.flatten() });
      return;
    }

    const db = getDb();
    const d = parsed.data;
    const result = await db.query(
      `INSERT INTO saved_configurations (user_id, recommendation_id, tier, title, configuration, cost_breakdown, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [
        req.user!.id,
        d.recommendationId ?? null,
        d.tier,
        d.title,
        JSON.stringify(d.configuration),
        JSON.stringify(d.costBreakdown),
        d.notes,
      ]
    );
    res.status(201).json({ savedConfig: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete('/saved-configs/:id', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const db = getDb();
    const id = parseInt(String(req.params.id), 10);
    await db.query('DELETE FROM saved_configurations WHERE id = $1 AND user_id = $2', [id, req.user!.id]);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

router.get('/consultation/list', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const db = getDb();
    const result = await db.query(
      'SELECT * FROM consultation_enquiries WHERE user_id = $1 ORDER BY created_at DESC',
      [req.user!.id]
    );
    res.json({ enquiries: result.rows });
  } catch (err) {
    next(err);
  }
});

router.post('/consultation', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const schema = z.object({
      recommendationId: z.number().nullable().optional(),
      customerName: z.string().min(2),
      customerEmail: z.string().email(),
      companyName: z.string().min(1),
      preferredTier: z.string().optional().default('balanced'),
      message: z.string().min(5),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid consultation request', details: parsed.error.flatten() });
      return;
    }

    const db = getDb();
    const d = parsed.data;
    const result = await db.query(
      `INSERT INTO consultation_enquiries (user_id, recommendation_id, customer_name, customer_email, company_name, preferred_tier, message, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,'pending') RETURNING *`,
      [req.user?.id ?? null, d.recommendationId ?? null, d.customerName, d.customerEmail, d.companyName, d.preferredTier, d.message]
    );

    const emailResult = await sendEmailNotification({
      to: d.customerEmail,
      subject: `DATACORE AI Consultation Request Received (${d.companyName})`,
      text: `Hello ${d.customerName},\n\nWe received your infrastructure consultation request for the ${d.preferredTier} architecture tier.\n\nSummary: ${d.message}\n\nAn enterprise solutions architect will review your verified BOM and respond shortly.\n\n— DATACORE AI Engineering`,
    });

    res.status(201).json({ enquiry: result.rows[0], emailNotification: emailResult });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const db = getDb();
    const id = parseInt(String(req.params.id), 10);
    const result = await db.query(
      `SELECT r.*, cr.project_name, cr.workloads, cr.performance_reqs, cr.infrastructure_reqs, cr.budget_reqs,
              c.company_name, c.contact_email
       FROM ai_recommendations r
       JOIN customer_requirements cr ON cr.id = r.requirement_id
       LEFT JOIN customers c ON c.id = cr.customer_id
       WHERE r.id = $1`,
      [id]
    );
    const row = result.rows[0];
    if (!row) {
      res.status(404).json({ error: 'Recommendation not found.' });
      return;
    }
    res.json({ recommendation: row });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/pdf', optionalAuth, async (req, res, next) => {
  try {
    const db = getDb();
    const id = parseInt(String(req.params.id), 10);
    const result = await db.query(
      `SELECT r.*, cr.project_name, c.company_name, c.contact_email
       FROM ai_recommendations r
       JOIN customer_requirements cr ON cr.id = r.requirement_id
       LEFT JOIN customers c ON c.id = cr.customer_id
       WHERE r.id = $1`,
      [id]
    );
    const row = result.rows[0];
    if (!row) {
      res.status(404).json({ error: 'Recommendation not found.' });
      return;
    }

    const pdfBuffer = await generateProposalPdfBuffer({
      projectName: row.project_name || 'DATACORE Infrastructure Plan',
      companyName: row.company_name || 'Enterprise Client',
      contactEmail: row.contact_email || 'client@datacore.ai',
      createdAt: new Date(row.created_at).toISOString(),
      analysis: {
        completenessStatus: row.completeness_status,
        clarifyingQuestions: row.clarifying_questions || [],
        optionBudget: row.option_budget,
        optionBalanced: row.option_balanced,
        optionHighPerf: row.option_high_perf,
        reasoningSummary: row.reasoning_summary,
      },
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="datacore-proposal-${id}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
});

export default router;
