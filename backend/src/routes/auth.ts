import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { getDb } from '../config/db.js';
import { requireAuth, signToken, type AuthenticatedRequest } from '../middleware/auth.js';

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  fullName: z.string().min(2),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post('/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid registration details', details: parsed.error.flatten() });
      return;
    }

    const db = getDb();
    const { email, password, fullName } = parsed.data;
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await db.query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (existing.rows.length > 0) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await db.query<{ id: number; email: string; full_name: string; role: 'customer' | 'admin' }>(
      `INSERT INTO users (email, password_hash, full_name, role)
       VALUES ($1, $2, $3, 'customer')
       RETURNING id, email, full_name, role`,
      [normalizedEmail, passwordHash, fullName.trim()]
    );

    const user = result.rows[0];
    const authUser = {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
    };

    res.status(201).json({ token: signToken(authUser), user: authUser });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const db = getDb();
    const { email, password } = parsed.data;
    const normalizedEmail = email.toLowerCase().trim();

    const result = await db.query<{
      id: number;
      email: string;
      password_hash: string;
      full_name: string;
      role: 'customer' | 'admin';
    }>('SELECT id, email, password_hash, full_name, role FROM users WHERE email = $1', [normalizedEmail]);

    const user = result.rows[0];
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const authUser = {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
    };

    res.json({ token: signToken(authUser), user: authUser });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

export default router;
