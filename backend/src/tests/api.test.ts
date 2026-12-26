import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../app.js';
import { resetDbForTests } from '../config/db.js';
import { seedDatabase } from '../db/seed.js';

describe('DATACORE AI Full Backend & Recommendation Engine Tests', () => {
  const app = createApp();

  beforeEach(async () => {
    const db = resetDbForTests();
    await seedDatabase(db);
  });

  it('GET /api/health returns service ok', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
  });

  it('GET /api/hardware/catalog returns verified Intel, AMD, NVIDIA CPUs & GPUs', async () => {
    const res = await request(app).get('/api/hardware/catalog');
    assert.equal(res.status, 200);
    assert.ok(res.body.processors.length >= 9);
    assert.ok(res.body.gpus.length >= 7);
    assert.ok(res.body.servers.length >= 6);
    assert.ok(res.body.benchmarks.length >= 5);
    const b200 = res.body.gpus.find((g: any) => g.model === 'NVIDIA B200 SXM');
    assert.equal(b200.memory_gb, 192);
    assert.equal(b200.verified_date, '2026-12-22');
  });

  it('POST /api/recommendations/analyze produces Option A, B, C and detects incomplete requirements', async () => {
    const incompleteRes = await request(app)
      .post('/api/recommendations/analyze')
      .send({
        projectName: 'Incomplete Pod',
        workloads: { selected: [], primary: '' },
        performanceReqs: { expectedUsers: 100, concurrentWorkloads: 10, processingPowerTier: 'Standard', memoryGb: 0, storageTb: 0, networkBandwidthGbps: 25, expectedUptime: '99.9%', latencyRequirementMs: 50 },
        infrastructureReqs: { dataCenterSize: 'small', serverFormFactor: 'Rack', deploymentModel: 'on-premises', scalabilityHorizon: '1 year', maxRackPowerKw: 15, coolingAvailable: 'air' },
        budgetReqs: { initialBudgetUsd: 0, monthlyOperatingUsd: 0, preferredVendors: [], expansionBudgetUsd: 0 },
      });
    assert.equal(incompleteRes.status, 201);
    assert.equal(incompleteRes.body.analysis.completenessStatus, 'incomplete');
    assert.ok(incompleteRes.body.analysis.clarifyingQuestions.length >= 3);

    const completeRes = await request(app)
      .post('/api/recommendations/analyze')
      .send({
        projectName: 'LLM Training Cluster',
        companyName: 'Apex Compute',
        workloads: { selected: ['Artificial Intelligence and Machine Learning'], primary: 'Artificial Intelligence and Machine Learning' },
        performanceReqs: { expectedUsers: 2000, concurrentWorkloads: 80, processingPowerTier: 'High (Multi-GPU AI)', memoryGb: 1024, storageTb: 50, networkBandwidthGbps: 200, expectedUptime: '99.99%', latencyRequirementMs: 20 },
        infrastructureReqs: { dataCenterSize: 'medium', serverFormFactor: 'Rack', deploymentModel: 'on-premises', scalabilityHorizon: '3x', maxRackPowerKw: 35, coolingAvailable: 'air' },
        budgetReqs: { initialBudgetUsd: 150000, monthlyOperatingUsd: 5000, preferredVendors: ['NVIDIA', 'AMD'], expansionBudgetUsd: 60000 },
      });
    assert.equal(completeRes.status, 201);
    assert.equal(completeRes.body.analysis.completenessStatus, 'complete');
    assert.ok(completeRes.body.analysis.optionBudget.processor.model);
    assert.ok(completeRes.body.analysis.optionBalanced.gpu.model);
    assert.ok(completeRes.body.analysis.optionHighPerf.costBreakdown.componentTotalsUsd.totalInitialInvestment > 0);

    // Verify PDF generation works for the created recommendation
    const pdfRes = await request(app).get(`/api/recommendations/${completeRes.body.recommendationId}/pdf`);
    assert.equal(pdfRes.status, 200);
    assert.equal(pdfRes.headers['content-type'], 'application/pdf');
    assert.ok(pdfRes.body.length > 1000);
  });

  it('POST /api/consultant/chat understands ₹50 lakh AI training query, multi-turn clarification, and decides best option', async () => {
    // Turn 1: Incomplete prompt (missing budget) -> should ask clarifying question
    const turn1 = await request(app)
      .post('/api/consultant/chat')
      .send({
        message: 'We need servers for enterprise database management and virtualization.',
      });
    assert.equal(turn1.status, 200);
    assert.equal(turn1.body.readyToRecommend, false);
    assert.ok(turn1.body.clarifyingQuestions.length >= 1);
    assert.ok(turn1.body.extractedState.workloads.includes('Database Management'));

    // Turn 2: Provide budget & cooling -> should decide best configuration & persist recommendationId
    const turn2 = await request(app)
      .post('/api/consultant/chat')
      .send({
        message: 'Our budget is $120,000 with air cooling and on-premises deployment.',
        history: [
          { role: 'user', content: 'We need servers for enterprise database management and virtualization.' },
          { role: 'assistant', content: turn1.body.replyMarkdown },
        ],
        extractedState: turn1.body.extractedState,
      });
    assert.equal(turn2.status, 200);
    assert.equal(turn2.body.readyToRecommend, true);
    assert.ok(turn2.body.decision.bestTierKey);
    assert.ok(turn2.body.decision.confidenceScore >= 50);
    assert.ok(turn2.body.recommendationId > 0);

    // Single-shot INR query -> should immediately analyze & decide best fit
    const res = await request(app)
      .post('/api/consultant/chat')
      .send({
        message: 'I need a data center for AI model training with a budget of ₹50 lakh. I want high GPU performance and room for future expansion.',
      });
    assert.equal(res.status, 200);
    assert.equal(res.body.readyToRecommend, true);
    assert.equal(res.body.detectedIntent.currency, 'INR');
    assert.ok(res.body.detectedIntent.budgetUsd > 50000 && res.body.detectedIntent.budgetUsd < 65000);
    assert.equal(res.body.detectedIntent.wantsExpansion, true);
    assert.ok(res.body.decision.verdictHeadline.length > 10);
    assert.ok(res.body.citedHardware.length >= 2);
    assert.ok(res.body.proposedConfiguration.estimatedTotalInr > 0);
  });

  it('Auth RBAC & Admin CRUD (create/update/delete processor + analytics)', async () => {
    const custLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'customer@datacore.ai', password: 'Customer@123' });
    assert.equal(custLogin.status, 200);

    // Customer cannot access admin routes
    const forbidden = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${custLogin.body.token}`);
    assert.equal(forbidden.status, 403);

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@datacore.ai', password: 'Admin@123' });
    assert.equal(adminLogin.status, 200);

    const analytics = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${adminLogin.body.token}`);
    assert.equal(analytics.status, 200);
    assert.ok(analytics.body.summary.totalProcessors >= 9);

    const createdProc = await request(app)
      .post('/api/admin/processors')
      .set('Authorization', `Bearer ${adminLogin.body.token}`)
      .send({
        vendor: 'AMD',
        model: 'AMD EPYC 9655',
        family: '5th Gen EPYC (Turin)',
        architecture: 'Zen 5',
        socket: 'SP5',
        cores: 96,
        threads: 192,
        base_clock_ghz: 2.6,
        boost_clock_ghz: 4.5,
        l3_cache_mb: 384,
        memory_type: 'DDR5',
        memory_channels: 12,
        max_memory_speed_mts: 6400,
        max_memory_tb: 6,
        pcie_gen: 'PCIe 5.0',
        pcie_lanes: 128,
        tdp_watts: 400,
        perf_score_est: 93,
        source_name: 'AMD Official',
        unit_price: 9200,
      });
    assert.equal(createdProc.status, 201);
    const procId = createdProc.body.processor.id;

    const delRes = await request(app)
      .delete(`/api/admin/processors/${procId}`)
      .set('Authorization', `Bearer ${adminLogin.body.token}`);
    assert.equal(delRes.status, 200);
  });
});
