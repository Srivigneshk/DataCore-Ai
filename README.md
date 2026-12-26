# DATACORE AI – Intelligent Data Center Planning & Hardware Recommendation Platform

Enterprise-grade full-stack data center architecture & hardware recommendation platform built with **React + TypeScript + Tailwind CSS + Recharts** on the frontend and **Node.js + Express + PostgreSQL** on the backend.

## Key Capabilities

1. **Multi-Step Customer Requirement Collection** (`/analyze`) — Captures business info, 9 workload profiles, performance & SLA targets, rack/cooling/deployment constraints, and CAPEX/OPEX budget with Save Draft & Edit Later support.
2. **AI Hardware Recommendation Engine** (`backend/src/services/recommendationEngine.ts`) — Evaluates verified Intel Xeon 6/5th Gen, AMD EPYC Turin/Genoa, NVIDIA Grace CPU Superchip, NVIDIA B200/H200/H100/RTX PRO 6000 Blackwell/L40S, and AMD Instinct MI325X/MI300X accelerators along with servers, motherboards, RAM, NVMe/HDD storage, NICs, InfiniBand/Ethernet switches, PSUs, and cooling. Generates **Option A (Budget)**, **Option B (Balanced)**, and **Option C (High Performance)**.
3. **Hardware Comparison Dashboard** (`/compare`) — Interactive Recharts graphs and side-by-side comparison tables with `Verified Spec`, `Published Benchmark` (MLPerf v4.1/v5.0 & SPECrate2017), and `Market / Cost Estimate` badges.
4. **Infrastructure Cost Calculator** (`/calculator`) — Live component quantities, transparent formulas, USD (`$`) & INR (`₹`) currency toggle, monthly electricity/operating costs, cost per server, cost per rack, and expansion estimates.
5. **AI Infrastructure Consultant** (`/consultant`) — Natural language assistant (supports INR ₹ lakh/crore and USD budgets) grounded strictly in the verified PostgreSQL hardware catalogue.
6. **Customer & Admin Dashboards** (`/dashboard`, `/admin`) — PDF report downloads (`pdfkit`), saved configurations, consultation enquiries (`nodemailer`), and full Admin CRUD + Analytics.

## Quick Local Run

```bash
npm run install:all
```

In `backend/.env` (optional — runs automatically in `pg-mem` PostgreSQL mode if `DATABASE_URL` is blank, or connects to Supabase/managed PostgreSQL when `DATABASE_URL` is set):

```bash
npm run dev:backend
npm run dev:frontend
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`
- Demo Customer: `customer@datacore.ai` / `Customer@123`
- Demo Admin: `admin@datacore.ai` / `Admin@123`

## Deployment (Vercel + Render + Supabase)

1. **Database (Supabase / Managed PostgreSQL)**: Create a PostgreSQL instance, run `backend/sql/schema.sql`, and copy the connection URI as `DATABASE_URL`.
2. **Backend (Render)**: Deploy using `render.yaml` (`rootDir: backend`, `buildCommand: npm install && npm run build`, `startCommand: npm run migrate && npm run seed && npm start`). Set `DATABASE_URL`, `JWT_SECRET`, and `CORS_ORIGIN` (your Vercel URL).
3. **Frontend (Vercel)**: Deploy using `vercel.json` and set `VITE_API_URL` to your Render backend URL.
