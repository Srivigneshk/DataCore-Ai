import type { DbClient } from '../config/db.js';
import { env } from '../config/env.js';
import {
  generateInfrastructureAnalysis,
  type AnalysisResult,
  type GpuRow,
  type ProcessorRow,
  type RecommendedOption,
  type RequirementPayload,
} from './recommendationEngine.js';

export interface ExtractedRequirementState {
  workloads: string[];
  budgetUsd: number | null;
  originalBudgetText: string | null;
  currency: 'INR' | 'USD';
  coolingAvailable: 'air' | 'liquid' | 'both' | null;
  deploymentModel: 'on-premises' | 'cloud' | 'hybrid' | null;
  dataCenterSize: 'small' | 'medium' | 'large' | null;
  serverFormFactor: 'Rack' | 'Blade' | 'Any';
  preferredVendors: string[];
  expectedUsers: number | null;
  memoryGb: number | null;
  storageTb: number | null;
  wantsExpansion: boolean;
  prioritizeMaxPerformance: boolean;
  prioritizeLowCost: boolean;
  notes: string[];
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface BestChoiceDecision {
  bestTierKey: 'budget' | 'balanced' | 'high_performance';
  bestTierLabel: string;
  confidenceScore: number;
  verdictHeadline: string;
  verdictReason: string;
  whyBetterThanAlternatives: string[];
  runnerUpTierLabel: string;
  tierScores: Array<{
    tierKey: string;
    tierLabel: string;
    score: number;
    estimatedTotalUsd: number;
    estimatedTotalInr: number;
  }>;
}

export interface ConsultantResponse {
  replyMarkdown: string;
  readyToRecommend: boolean;
  extractedState: ExtractedRequirementState;
  quickReplies: string[];
  detectedIntent: {
    workloads: string[];
    budgetUsd: number | null;
    originalBudgetText: string | null;
    currency: 'INR' | 'USD';
    wantsExpansion: boolean;
    needsClarification: boolean;
  };
  clarifyingQuestions: string[];
  citedHardware: Array<{
    type: 'processor' | 'gpu';
    model: string;
    specsSummary: string;
    priceUsd: number;
    priceType: string;
    sourceName: string;
    verifiedDate: string;
  }>;
  decision: BestChoiceDecision | null;
  analysis: AnalysisResult | null;
  recommendationId: number | null;
  proposedConfiguration: {
    tierLabel: string;
    processor: string;
    gpu: string | null;
    server: string;
    estimatedTotalUsd: number;
    estimatedTotalInr: number;
    estimatedPowerKw: number;
  } | null;
  usedLlm: boolean;
}

export function createEmptyState(): ExtractedRequirementState {
  return {
    workloads: [],
    budgetUsd: null,
    originalBudgetText: null,
    currency: 'USD',
    coolingAvailable: null,
    deploymentModel: null,
    dataCenterSize: null,
    serverFormFactor: 'Rack',
    preferredVendors: [],
    expectedUsers: null,
    memoryGb: null,
    storageTb: null,
    wantsExpansion: false,
    prioritizeMaxPerformance: false,
    prioritizeLowCost: false,
    notes: [],
  };
}

function parseBudgetFromMessage(message: string): { budgetUsd: number | null; currency: 'INR' | 'USD'; originalText: string | null } {
  const lower = message.toLowerCase();

  const croreMatch = lower.match(/(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(?:crore|crores|cr)\b/i);
  if (croreMatch) {
    const inr = parseFloat(croreMatch[1]) * 10_000_000;
    return {
      budgetUsd: Math.round(inr / env.USD_TO_INR_RATE),
      currency: 'INR',
      originalText: `₹${croreMatch[1]} Crore (₹${inr.toLocaleString('en-IN')})`,
    };
  }

  const lakhMatch = lower.match(/(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(?:lakh|lakhs|lac|l)\b/i);
  if (lakhMatch) {
    const inr = parseFloat(lakhMatch[1]) * 100_000;
    return {
      budgetUsd: Math.round(inr / env.USD_TO_INR_RATE),
      currency: 'INR',
      originalText: `₹${lakhMatch[1]} Lakh (₹${inr.toLocaleString('en-IN')})`,
    };
  }

  const inrRawMatch = lower.match(/(?:₹|rs\.?\s*|inr\s*)(\d{1,3}(?:,\d{2,3})+|\d{5,})/i);
  if (inrRawMatch) {
    const inr = parseInt(inrRawMatch[1].replace(/,/g, ''), 10);
    return {
      budgetUsd: Math.round(inr / env.USD_TO_INR_RATE),
      currency: 'INR',
      originalText: `₹${inr.toLocaleString('en-IN')}`,
    };
  }

  const usdMillionMatch = lower.match(/\$\s*(\d+(?:\.\d+)?)\s*m\b/i);
  if (usdMillionMatch) {
    const usd = Math.round(parseFloat(usdMillionMatch[1]) * 1_000_000);
    return { budgetUsd: usd, currency: 'USD', originalText: `$${usdMillionMatch[1]}M` };
  }

  const usdKMatch = lower.match(/(?:\$\s*|usd\s*)(\d+(?:\.\d+)?)\s*k\b|\b(\d+(?:\.\d+)?)\s*k\s*(?:usd|dollars|\$)/i);
  if (usdKMatch) {
    const num = parseFloat(usdKMatch[1] || usdKMatch[2]);
    const usd = Math.round(num * 1000);
    return { budgetUsd: usd, currency: 'USD', originalText: `$${usd.toLocaleString()}` };
  }

  const usdExactMatch = lower.match(/\$\s*(\d{1,3}(?:,\d{3})+|\d{4,})/);
  if (usdExactMatch) {
    const usd = parseInt(usdExactMatch[1].replace(/,/g, ''), 10);
    return { budgetUsd: usd, currency: 'USD', originalText: `$${usd.toLocaleString()}` };
  }

  return {
    budgetUsd: null,
    currency: lower.includes('₹') || lower.includes('inr') || lower.includes('lakh') ? 'INR' : 'USD',
    originalText: null,
  };
}

function detectWorkloadsFromMessage(message: string): string[] {
  const lower = message.toLowerCase();
  const detected: string[] = [];
  if (/(ai|ml|machine learning|deep learning|llm|training|inference|neural|rag|genai|model)/i.test(lower)) {
    detected.push('Artificial Intelligence and Machine Learning');
  }
  if (/(hpc|high-performance|simulation|scientific|cfd|finite element|genomics)/i.test(lower)) {
    detected.push('High-Performance Computing');
  }
  if (/(database|sql|postgres|oracle|oltp|olap|erp|mysql|mongo)/i.test(lower)) {
    detected.push('Database Management');
  }
  if (/(virtualization|vm|vmware|proxmox|vdi|hypervisor|kvm)/i.test(lower)) {
    detected.push('Virtualization');
  }
  if (/(cloud|kubernetes|k8s|saas|microservices|containers|docker)/i.test(lower)) {
    detected.push('Cloud Computing');
  }
  if (/(video|render|3d|vfx|transcoding|streaming|blender)/i.test(lower)) {
    detected.push('Video Rendering');
  }
  if (/(big data|spark|hadoop|analytics|data lake|warehouse|etl|kafka)/i.test(lower)) {
    detected.push('Big Data Analytics');
  }
  if (/(web hosting|website|ecommerce|cdn|nginx)/i.test(lower)) {
    detected.push('Web Hosting');
  }
  if (/(enterprise|crm|sap|internal apps|business apps)/i.test(lower)) {
    detected.push('Enterprise Applications');
  }
  return detected;
}

export function mergeMessageIntoState(prev: ExtractedRequirementState, message: string): ExtractedRequirementState {
  const next: ExtractedRequirementState = {
    ...prev,
    workloads: [...prev.workloads],
    preferredVendors: [...prev.preferredVendors],
    notes: [...prev.notes, message],
  };

  const lower = message.toLowerCase();

  // Workloads
  for (const w of detectWorkloadsFromMessage(message)) {
    if (!next.workloads.includes(w)) next.workloads.push(w);
  }

  // Budget
  const b = parseBudgetFromMessage(message);
  if (b.budgetUsd !== null) {
    next.budgetUsd = b.budgetUsd;
    next.originalBudgetText = b.originalText;
    next.currency = b.currency;
  } else if (lower.includes('inr') || lower.includes('₹') || lower.includes('rupee')) {
    next.currency = 'INR';
  }

  // Cooling
  if (/(liquid|dlc|immersion)/i.test(lower)) next.coolingAvailable = 'liquid';
  else if (/(both air and liquid|hybrid cooling)/i.test(lower)) next.coolingAvailable = 'both';
  else if (/\bair\b|air-cooled|standard cooling/i.test(lower)) next.coolingAvailable = 'air';

  // Deployment
  if (/on-prem|on prem|private data center|colocation|colo/i.test(lower)) next.deploymentModel = 'on-premises';
  else if (/hybrid/i.test(lower)) next.deploymentModel = 'hybrid';
  else if (/\bcloud\b/i.test(lower)) next.deploymentModel = 'cloud';

  // Scale
  if (/(large|hyperscale|10\+ racks|enterprise-wide|thousands of users|10,?000\+)/i.test(lower)) next.dataCenterSize = 'large';
  else if (/(medium|mid-size|3-10 racks|growing team)/i.test(lower)) next.dataCenterSize = 'medium';
  else if (/(small|startup|edge|1 rack|single node|pilot|poc)/i.test(lower)) next.dataCenterSize = 'small';

  // Form factor
  if (/blade/i.test(lower)) next.serverFormFactor = 'Blade';
  else if (/rack/i.test(lower)) next.serverFormFactor = 'Rack';

  // Vendors
  if (/nvidia/i.test(lower) && !next.preferredVendors.includes('NVIDIA')) next.preferredVendors.push('NVIDIA');
  if (/amd|epyc|instinct/i.test(lower) && !next.preferredVendors.includes('AMD')) next.preferredVendors.push('AMD');
  if (/intel|xeon/i.test(lower) && !next.preferredVendors.includes('Intel')) next.preferredVendors.push('Intel');

  // Users / Memory / Storage extraction
  const usersMatch = lower.match(/(\d[\d,]*)\s*(?:users|employees|concurrent users)/i);
  if (usersMatch) next.expectedUsers = parseInt(usersMatch[1].replace(/,/g, ''), 10);

  const memTbMatch = lower.match(/(\d+(?:\.\d+)?)\s*tb\s*(?:ram|memory)/i);
  const memGbMatch = lower.match(/(\d+)\s*gb\s*(?:ram|memory)/i);
  if (memTbMatch) next.memoryGb = Math.round(parseFloat(memTbMatch[1]) * 1024);
  else if (memGbMatch) next.memoryGb = parseInt(memGbMatch[1], 10);

  const storageMatch = lower.match(/(\d+(?:\.\d+)?)\s*tb\s*(?:storage|nvme|ssd|disk)/i);
  if (storageMatch) next.storageTb = Math.round(parseFloat(storageMatch[1]));

  // Priorities
  if (/(expan|scal|future|grow|upgrade|add more)/i.test(lower)) next.wantsExpansion = true;
  if (/(max performance|highest performance|best gpu|flagship|no compromise|fastest|high gpu performance)/i.test(lower)) {
    next.prioritizeMaxPerformance = true;
  }
  if (/(cheap|lowest cost|tight budget|cost-effective|budget friendly|save money|affordable)/i.test(lower)) {
    next.prioritizeLowCost = true;
  }

  return next;
}

export function decideBestConfiguration(
  analysis: AnalysisResult,
  state: ExtractedRequirementState
): BestChoiceDecision {
  const options: RecommendedOption[] = [
    analysis.optionBudget,
    analysis.optionBalanced,
    analysis.optionHighPerf,
  ];
  const budgetUsd = state.budgetUsd ?? 100000;

  const scored = options.map((opt) => {
    let score = 70;
    const cost = opt.metrics.estimatedTotalInitialUsd;
    const ratio = cost / Math.max(1000, budgetUsd);

    // Budget adherence scoring
    if (ratio <= 1.05) {
      score += 18;
    } else if (ratio <= 1.25) {
      score += 6;
    } else if (ratio <= 1.6) {
      score -= 12;
    } else {
      score -= 32;
    }

    // Cooling compatibility check
    const cooling = state.coolingAvailable ?? 'air';
    const needsLiquid = opt.gpu && opt.gpu.tdpWatts >= 1000;
    if (cooling === 'air' && needsLiquid) {
      score -= 22;
    } else if (cooling === 'liquid' && opt.tierKey === 'high_performance') {
      score += 10;
    }

    // User priorities
    if (state.wantsExpansion) {
      score += Math.round((opt.metrics.scalabilityScore - 75) * 0.45);
    }
    if (state.prioritizeMaxPerformance) {
      if (opt.tierKey === 'high_performance') score += 12;
      if (opt.tierKey === 'balanced') score += 8;
      if (opt.tierKey === 'budget') score -= 8;
    }
    if (state.prioritizeLowCost) {
      if (opt.tierKey === 'budget') score += 16;
      if (opt.tierKey === 'high_performance') score -= 14;
    }

    // Balanced default tie-breaker for enterprise reliability & growth
    if (opt.tierKey === 'balanced') score += 6;

    return {
      opt,
      score: Math.max(40, Math.min(99, Math.round(score))),
    };
  });

  scored.sort((a, b) => b.score - a.score);
  const winner = scored[0];
  const runnerUp = scored[1];

  const budgetText = state.currency === 'INR'
    ? `₹${winner.opt.metrics.estimatedTotalInitialInr.toLocaleString('en-IN')} ($${winner.opt.metrics.estimatedTotalInitialUsd.toLocaleString()})`
    : `$${winner.opt.metrics.estimatedTotalInitialUsd.toLocaleString()} (₹${winner.opt.metrics.estimatedTotalInitialInr.toLocaleString('en-IN')})`;

  const whyBetter: string[] = [];
  for (const other of scored.slice(1)) {
    const diffUsd = other.opt.metrics.estimatedTotalInitialUsd - winner.opt.metrics.estimatedTotalInitialUsd;
    if (other.opt.tierKey === 'high_performance' && diffUsd > 0) {
      whyBetter.push(
        `Outscores ${other.opt.tierLabel} on budget fit by saving $${diffUsd.toLocaleString()} while avoiding ${
          other.opt.gpu && other.opt.gpu.tdpWatts >= 1000 ? '1000W liquid-cooling facility retrofits' : 'over-provisioned CAPEX'
        }.`
      );
    } else if (other.opt.tierKey === 'budget') {
      whyBetter.push(
        `Outperforms ${other.opt.tierLabel} with ${winner.opt.metrics.scalabilityScore}/100 expansion headroom and stronger ${
          winner.opt.gpu ? `${winner.opt.gpu.memoryGb}GB ${winner.opt.gpu.memoryType}` : `${winner.opt.processor.cores}-core`
        } throughput.`
      );
    } else {
      whyBetter.push(
        `Delivers a better balance of verified performance, thermal compatibility (${winner.opt.metrics.estimatedPowerKw} kW), and TCO than ${other.opt.tierLabel}.`
      );
    }
  }

  return {
    bestTierKey: winner.opt.tierKey,
    bestTierLabel: winner.opt.tierLabel,
    confidenceScore: winner.score,
    verdictHeadline: `Best Decision: ${winner.opt.tierLabel} — ${winner.opt.processor.model}${
      winner.opt.gpu ? ` + ${winner.opt.gpu.model}` : ''
    } (${budgetText})`,
    verdictReason: `After evaluating all 3 infrastructure tiers against your ${state.workloads.join(', ') || 'enterprise'} workload, ${
      state.originalBudgetText || `$${budgetUsd.toLocaleString()}`
    } budget, ${state.coolingAvailable ?? 'air'} cooling profile, and ${
      state.wantsExpansion ? 'future expansion goals' : 'SLA targets'
    }, ${winner.opt.tierLabel} achieves the highest overall suitability score (${winner.score}/100).`,
    whyBetterThanAlternatives: whyBetter,
    runnerUpTierLabel: runnerUp.opt.tierLabel,
    tierScores: scored.map((s) => ({
      tierKey: s.opt.tierKey,
      tierLabel: s.opt.tierLabel,
      score: s.score,
      estimatedTotalUsd: s.opt.metrics.estimatedTotalInitialUsd,
      estimatedTotalInr: s.opt.metrics.estimatedTotalInitialInr,
    })),
  };
}

export async function runConsultantChat(
  db: DbClient,
  message: string,
  options: {
    history?: ChatTurn[];
    extractedState?: ExtractedRequirementState;
    forceRecommend?: boolean;
    userId?: number | null;
  } = {}
): Promise<ConsultantResponse> {
  const prevState = options.extractedState ?? createEmptyState();
  const state = mergeMessageIntoState(prevState, message);
  const history = options.history ?? [];

  const procsRes = await db.query<ProcessorRow>(
    `SELECT p.*, hp.unit_price, hp.price_type
     FROM processors p
     LEFT JOIN hardware_prices hp ON hp.hardware_type = 'processor' AND hp.hardware_id = p.id
     ORDER BY p.perf_score_est DESC`
  );
  const gpusRes = await db.query<GpuRow>(
    `SELECT g.*, hp.unit_price, hp.price_type
     FROM gpus g
     LEFT JOIN hardware_prices hp ON hp.hardware_type = 'gpu' AND hp.hardware_id = g.id
     ORDER BY g.ai_suitability_score DESC`
  );

  // Determine missing core slots before committing a final recommendation
  const clarifyingQuestions: string[] = [];
  if (state.workloads.length === 0) {
    clarifyingQuestions.push('What primary workloads will you run (e.g., AI model training/inference, Databases, Virtualization, Cloud, HPC, or Video Rendering)?');
  }
  if (state.budgetUsd === null) {
    clarifyingQuestions.push('What is your target initial hardware budget (in USD $ or INR ₹ lakh/crore)?');
  }
  if (!state.coolingAvailable && history.length === 0 && !options.forceRecommend) {
    // Only block on cooling if budget/workload are also missing; otherwise inform assumption and proceed!
  }

  const hasEnoughCoreInfo = state.workloads.length > 0 && state.budgetUsd !== null;
  const shouldDecideNow = Boolean(options.forceRecommend) || hasEnoughCoreInfo || history.length >= 4;

  if (!shouldDecideNow) {
    const quickReplies: string[] = [];
    if (state.workloads.length === 0) {
      quickReplies.push(
        'AI model training & LLM inference',
        'Enterprise databases & virtualization',
        'High-performance computing & analytics'
      );
    } else if (state.budgetUsd === null) {
      quickReplies.push(
        'Budget around ₹50 lakh with air cooling & future expansion',
        'Budget $120,000 for on-premises rack servers',
        'Budget $350,000 for high-performance GPU cluster'
      );
    }

    const understoodParts: string[] = [];
    if (state.workloads.length > 0) understoodParts.push(`Workloads: ${state.workloads.join(', ')}`);
    if (state.budgetUsd !== null) understoodParts.push(`Budget: ${state.originalBudgetText || `$${state.budgetUsd.toLocaleString()}`}`);
    if (state.coolingAvailable) understoodParts.push(`Cooling: ${state.coolingAvailable}`);
    if (state.wantsExpansion) understoodParts.push('Priority: Future Expansion');

    const askMarkdown = [
      understoodParts.length > 0
        ? `Got it — here is what I have captured so far:\n- ${understoodParts.join('\n- ')}`
        : `I'm ready to analyze your data center requirements and decide the best hardware architecture for you.`,
      ``,
      `Before I select the optimal CPU, GPU, and server configuration from our verified catalogue, please clarify:`,
      ...clarifyingQuestions.map((q, i) => `${i + 1}. **${q}**`),
      ``,
      `*(You can also mention cooling availability—air vs. direct liquid cooling—or click **Decide Best Architecture Now** anytime.)*`,
    ].join('\n');

    return {
      replyMarkdown: askMarkdown,
      readyToRecommend: false,
      extractedState: state,
      quickReplies,
      detectedIntent: {
        workloads: state.workloads,
        budgetUsd: state.budgetUsd,
        originalBudgetText: state.originalBudgetText,
        currency: state.currency,
        wantsExpansion: state.wantsExpansion,
        needsClarification: true,
      },
      clarifyingQuestions,
      citedHardware: [],
      decision: null,
      analysis: null,
      recommendationId: null,
      proposedConfiguration: null,
      usedLlm: false,
    };
  }

  // Enough info gathered -> run full engine + persist requirement & recommendation + decide winner!
  const effectiveWorkloads = state.workloads.length > 0 ? state.workloads : ['Artificial Intelligence and Machine Learning'];
  const effectiveBudgetUsd = state.budgetUsd ?? 75000;
  const effectiveCooling = state.coolingAvailable ?? 'air';
  const effectiveDeployment = state.deploymentModel ?? 'on-premises';
  const effectiveSize =
    state.dataCenterSize ?? (effectiveBudgetUsd > 250000 ? 'large' : effectiveBudgetUsd > 80000 ? 'medium' : 'small');

  const syntheticReq: RequirementPayload = {
    projectName: `AI Architect: ${effectiveWorkloads[0]}`,
    companyName: 'Interactive Chat Consultation',
    industry: 'Enterprise Technology',
    businessType: 'Enterprise',
    contactName: 'Chat User',
    contactEmail: 'client@datacore.ai',
    workloads: {
      selected: effectiveWorkloads,
      primary: effectiveWorkloads[0],
      notes: state.notes.join(' | '),
    },
    performanceReqs: {
      expectedUsers: state.expectedUsers ?? 1000,
      concurrentWorkloads: 60,
      processingPowerTier: effectiveWorkloads[0].includes('Artificial Intelligence') ? 'High (Multi-GPU AI)' : 'Balanced Enterprise',
      memoryGb: state.memoryGb ?? (effectiveBudgetUsd < 70000 ? 512 : 1024),
      storageTb: state.storageTb ?? (effectiveBudgetUsd < 70000 ? 24 : 60),
      networkBandwidthGbps: effectiveBudgetUsd < 70000 ? 100 : 200,
      expectedUptime: '99.95%',
      latencyRequirementMs: 25,
    },
    infrastructureReqs: {
      dataCenterSize: effectiveSize,
      serverFormFactor: state.serverFormFactor,
      deploymentModel: effectiveDeployment,
      scalabilityHorizon: state.wantsExpansion ? '2-4x expansion within 24 months' : 'Standard 18-month growth',
      maxRackPowerKw: effectiveBudgetUsd < 70000 ? 22 : 35,
      coolingAvailable: effectiveCooling,
    },
    budgetReqs: {
      initialBudgetUsd: effectiveBudgetUsd,
      monthlyOperatingUsd: Math.round(effectiveBudgetUsd * 0.04),
      preferredVendors: state.preferredVendors,
      expansionBudgetUsd: Math.round(effectiveBudgetUsd * 0.4),
      currency: state.currency,
    },
  };

  const analysis = await generateInfrastructureAnalysis(db, syntheticReq);
  const decision = decideBestConfiguration(analysis, state);

  const bestFit =
    decision.bestTierKey === 'budget'
      ? analysis.optionBudget
      : decision.bestTierKey === 'high_performance'
      ? analysis.optionHighPerf
      : analysis.optionBalanced;

  const altOption =
    decision.bestTierKey === 'balanced' ? analysis.optionBudget : analysis.optionBalanced;

  // Persist customer_requirements & ai_recommendations so PDF & Dashboard work immediately
  let recommendationId: number | null = null;
  try {
    const custRes = await db.query<{ id: number }>(
      `INSERT INTO customers (user_id, company_name, industry, business_type, contact_name, contact_email, contact_phone)
       VALUES ($1,$2,$3,$4,$5,$6,'') RETURNING id`,
      [options.userId ?? null, 'AI Chat Consultation', 'Technology', 'Enterprise', 'Chat Client', 'client@datacore.ai']
    );
    const reqIns = await db.query<{ id: number }>(
      `INSERT INTO customer_requirements (customer_id, user_id, project_name, status, workloads, performance_reqs, infrastructure_reqs, budget_reqs)
       VALUES ($1,$2,$3,'analyzed',$4,$5,$6,$7) RETURNING id`,
      [
        custRes.rows[0].id,
        options.userId ?? null,
        syntheticReq.projectName,
        JSON.stringify(syntheticReq.workloads),
        JSON.stringify(syntheticReq.performanceReqs),
        JSON.stringify(syntheticReq.infrastructureReqs),
        JSON.stringify(syntheticReq.budgetReqs),
      ]
    );
    const recIns = await db.query<{ id: number }>(
      `INSERT INTO ai_recommendations (
        requirement_id, user_id, completeness_status, clarifying_questions,
        option_budget, option_balanced, option_high_perf, reasoning_summary
      ) VALUES ($1,$2,'complete',$3,$4,$5,$6,$7) RETURNING id`,
      [
        reqIns.rows[0].id,
        options.userId ?? null,
        JSON.stringify(clarifyingQuestions),
        JSON.stringify(analysis.optionBudget),
        JSON.stringify(analysis.optionBalanced),
        JSON.stringify(analysis.optionHighPerf),
        `${decision.verdictHeadline} — ${decision.verdictReason}`,
      ]
    );
    recommendationId = recIns.rows[0].id;
  } catch {
    // Non-fatal if DB insert skipped
  }

  const citedHardware: ConsultantResponse['citedHardware'] = [
    {
      type: 'processor',
      model: bestFit.processor.model,
      specsSummary: `${bestFit.processor.cores}C/${bestFit.processor.threads}T, ${bestFit.processor.tdpWatts}W TDP`,
      priceUsd: bestFit.processor.unitPriceUsd,
      priceType: bestFit.processor.priceType,
      sourceName: bestFit.processor.sourceName,
      verifiedDate: bestFit.processor.verifiedDate,
    },
  ];
  if (bestFit.gpu) {
    citedHardware.push({
      type: 'gpu',
      model: bestFit.gpu.model,
      specsSummary: `${bestFit.gpu.memoryGb} GB ${bestFit.gpu.memoryType}, ${bestFit.gpu.fp8Tflops} TFLOPS FP8, ${bestFit.gpu.tdpWatts}W TDP`,
      priceUsd: bestFit.gpu.unitPriceUsd,
      priceType: bestFit.gpu.priceType,
      sourceName: bestFit.gpu.sourceName,
      verifiedDate: bestFit.gpu.verifiedDate,
    });
  }
  if (altOption.gpu && altOption.gpu.model !== bestFit.gpu?.model) {
    citedHardware.push({
      type: 'gpu',
      model: altOption.gpu.model,
      specsSummary: `${altOption.gpu.memoryGb} GB ${altOption.gpu.memoryType}, ${altOption.gpu.fp8Tflops} TFLOPS FP8, ${altOption.gpu.tdpWatts}W TDP`,
      priceUsd: altOption.gpu.unitPriceUsd,
      priceType: altOption.gpu.priceType,
      sourceName: altOption.gpu.sourceName,
      verifiedDate: altOption.gpu.verifiedDate,
    });
  }

  let usedLlm = false;
  let llmText: string | null = null;

  if (env.OPENAI_API_KEY) {
    try {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.2,
          messages: [
            {
              role: 'system',
              content:
                'You are DATACORE AI, an enterprise data center architect. You have already evaluated the user requirements and decided the #1 Best Configuration. ONLY cite hardware specs, prices, and scores from the provided JSON. Explain clearly WHY the winning option is best over the alternatives.',
            },
            {
              role: 'user',
              content: JSON.stringify({
                userMessage: message,
                extractedState: state,
                decision,
                winningConfiguration: bestFit,
                catalogueSummary: {
                  processors: procsRes.rows.map((p) => p.model),
                  gpus: gpusRes.rows.map((g) => g.model),
                },
              }),
            },
          ],
        }),
      });
      if (resp.ok) {
        const json = (await resp.json()) as any;
        const content = json.choices?.[0]?.message?.content;
        if (content) {
          llmText = content;
          usedLlm = true;
        }
      }
    } catch {
      // Fall back to deterministic grounded synthesis
    }
  }

  const budgetDisplay = state.originalBudgetText
    ? `${state.originalBudgetText} (~$${effectiveBudgetUsd.toLocaleString()} USD)`
    : `$${effectiveBudgetUsd.toLocaleString()} USD (₹${(effectiveBudgetUsd * env.USD_TO_INR_RATE).toLocaleString('en-IN')})`;

  const deterministicMarkdown = [
    `### AI Verdict: ${decision.bestTierLabel} (Suitability Score: ${decision.confidenceScore}/100)`,
    `${decision.verdictReason}`,
    ``,
    `### 1. Requirement Analysis`,
    `- **Workloads:** ${effectiveWorkloads.join(', ')}`,
    `- **Target Budget:** ${budgetDisplay}`,
    `- **Environment & Cooling:** ${effectiveDeployment} • ${effectiveCooling} cooling • ${effectiveSize} footprint`,
    `- **Expansion Priority:** ${state.wantsExpansion ? 'High — reserving spare PCIe/rack capacity for multi-node scaling.' : 'Balanced'}`,
    ``,
    `### 2. Decided Best Hardware Architecture (Verified Catalogue)`,
    `- **Processor:** ${bestFit.processor.quantityTotal}x **${bestFit.processor.model}** — *Verified Spec:* ${bestFit.processor.cores}C/${bestFit.processor.threads}T, ${bestFit.processor.tdpWatts}W TDP (*$${bestFit.processor.unitPriceUsd.toLocaleString()}*, ${bestFit.processor.sourceName}, ${bestFit.processor.verifiedDate}).`,
    bestFit.gpu
      ? `- **GPU Accelerator:** ${bestFit.gpu.quantityTotal}x **${bestFit.gpu.model}** — *Verified Spec:* ${bestFit.gpu.memoryGb} GB ${bestFit.gpu.memoryType}, ${bestFit.gpu.fp8Tflops} TFLOPS FP8, ${bestFit.gpu.tdpWatts}W TDP (*$${bestFit.gpu.unitPriceUsd.toLocaleString()}*, ${bestFit.gpu.sourceName}, ${bestFit.gpu.verifiedDate}).`
      : `- **GPU Accelerator:** None required (CPU-optimized density).`,
    `- **Server Platform:** ${bestFit.serverCount}x **${bestFit.server.model}** (${bestFit.server.coolingType})`,
    `- **RAM & Storage:** ${bestFit.additionalHardware.ramCapacityTotalGb} GB ECC DDR5 + ${bestFit.additionalHardware.storageCapacityTotalTb} TB tiered NVMe/HDD`,
    `- **Estimated Initial Investment:** **$${bestFit.metrics.estimatedTotalInitialUsd.toLocaleString()}** (**₹${bestFit.metrics.estimatedTotalInitialInr.toLocaleString('en-IN')}**) • Power: **${bestFit.metrics.estimatedPowerKw} kW**`,
    ``,
    `### 3. Why This Beats the Other Options`,
    ...decision.whyBetterThanAlternatives.map((w) => `- ${w}`),
  ].join('\n');

  const followUpChips = [
    'What if we switch to liquid cooling?',
    'Reduce initial CAPEX by 25%',
    'Scale this cluster to 2x GPUs next year',
  ];

  return {
    replyMarkdown: llmText ?? deterministicMarkdown,
    readyToRecommend: true,
    extractedState: state,
    quickReplies: followUpChips,
    detectedIntent: {
      workloads: effectiveWorkloads,
      budgetUsd: state.budgetUsd,
      originalBudgetText: state.originalBudgetText,
      currency: state.currency,
      wantsExpansion: state.wantsExpansion,
      needsClarification: false,
    },
    clarifyingQuestions: [],
    citedHardware,
    decision,
    analysis,
    recommendationId,
    proposedConfiguration: {
      tierLabel: bestFit.tierLabel,
      processor: bestFit.processor.model,
      gpu: bestFit.gpu?.model ?? null,
      server: bestFit.server.model,
      estimatedTotalUsd: bestFit.metrics.estimatedTotalInitialUsd,
      estimatedTotalInr: bestFit.metrics.estimatedTotalInitialInr,
      estimatedPowerKw: bestFit.metrics.estimatedPowerKw,
    },
    usedLlm,
  };
}
