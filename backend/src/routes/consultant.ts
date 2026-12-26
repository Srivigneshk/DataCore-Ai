import { Router } from 'express';
import { z } from 'zod';
import { getDb } from '../config/db.js';
import { optionalAuth, type AuthenticatedRequest } from '../middleware/auth.js';
import { runConsultantChat } from '../services/consultantService.js';

const router = Router();

const chatSchema = z.object({
  message: z.string().min(1),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string(),
      })
    )
    .optional(),
  extractedState: z.any().optional(),
  forceRecommend: z.boolean().optional().default(false),
  saveProposal: z.boolean().optional().default(true),
});

router.post('/chat', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const parsed = chatSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a message describing your infrastructure needs.' });
      return;
    }

    const db = getDb();
    const response = await runConsultantChat(db, parsed.data.message, {
      history: parsed.data.history,
      extractedState: parsed.data.extractedState,
      forceRecommend: parsed.data.forceRecommend,
      userId: req.user?.id ?? null,
    });

    if (parsed.data.saveProposal && response.proposedConfiguration) {
      await db.query(
        `INSERT INTO infrastructure_proposals (user_id, recommendation_id, title, prompt_text, detected_budget_usd, detected_currency, proposal_data)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [
          req.user?.id ?? null,
          response.recommendationId,
          `${response.detectedIntent.workloads[0] ?? 'AI'} Infrastructure Decision`,
          parsed.data.message,
          response.detectedIntent.budgetUsd ?? response.proposedConfiguration.estimatedTotalUsd,
          response.detectedIntent.currency,
          JSON.stringify(response),
        ]
      );
    }

    res.json(response);
  } catch (err) {
    next(err);
  }
});

router.get('/proposals', optionalAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const db = getDb();
    const result = req.user
      ? await db.query('SELECT * FROM infrastructure_proposals WHERE user_id = $1 OR user_id IS NULL ORDER BY created_at DESC LIMIT 20', [req.user.id])
      : await db.query('SELECT * FROM infrastructure_proposals ORDER BY created_at DESC LIMIT 10');
    res.json({ proposals: result.rows });
  } catch (err) {
    next(err);
  }
});

export default router;
