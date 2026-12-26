import PDFDocument from 'pdfkit';
import type { AnalysisResult, RecommendedOption } from './recommendationEngine.js';

export interface PdfReportParams {
  projectName: string;
  companyName: string;
  contactEmail: string;
  createdAt: string;
  analysis: AnalysisResult;
}

function renderOptionSection(doc: PDFKit.PDFDocument, opt: RecommendedOption): void {
  doc.moveDown(0.7);
  doc.fillColor('#0F172A').fontSize(13).font('Helvetica-Bold').text(`${opt.tierLabel}`);
  doc.fillColor('#475569').fontSize(9.5).font('Helvetica').text(opt.tagline);
  doc.moveDown(0.3);

  const rows: Array<[string, string]> = [
    ['Server Chassis', `${opt.serverCount}x ${opt.server.model} (${opt.server.formFactor}, ${opt.server.rackUnits}U)`],
    ['Processor (Verified Spec)', `${opt.processor.quantityTotal}x ${opt.processor.model} (${opt.processor.cores}C/${opt.processor.threads}T, ${opt.processor.tdpWatts}W) — ${opt.processor.sourceName}`],
    ['GPU Accelerator', opt.gpu ? `${opt.gpu.quantityTotal}x ${opt.gpu.model} (${opt.gpu.memoryGb}GB ${opt.gpu.memoryType}, ${opt.gpu.fp8Tflops} TFLOPS FP8)` : 'None (CPU-Optimized Topology)'],
    ['RAM Configuration', `${opt.additionalHardware.ramCapacityTotalGb} GB (${opt.additionalHardware.ramConfiguration})`],
    ['Storage Configuration', `${opt.additionalHardware.storageCapacityTotalTb} TB (${opt.additionalHardware.storageConfiguration})`],
    ['Networking & Fabric', `${opt.additionalHardware.nicConfiguration} | ${opt.additionalHardware.fabricSwitch}`],
    ['Power & Cooling', `${opt.additionalHardware.psuSystem} | ${opt.additionalHardware.coolingSolution}`],
    ['Estimated Facility Power', `${opt.metrics.estimatedPowerKw} kW (~$${opt.metrics.estimatedMonthlyElectricityUsd.toLocaleString()}/mo electricity)`],
    ['Total Initial Investment', `$${opt.metrics.estimatedTotalInitialUsd.toLocaleString()} USD / INR ${opt.metrics.estimatedTotalInitialInr.toLocaleString('en-IN')}`],
    ['Scalability', `${opt.metrics.scalabilityScore}/100 — ${opt.metrics.scalabilitySummary}`],
  ];

  for (const [label, value] of rows) {
    doc.fillColor('#0284C7').font('Helvetica-Bold').fontSize(9).text(`${label}: `, { continued: true });
    doc.fillColor('#1E293B').font('Helvetica').fontSize(9).text(value);
  }

  doc.moveDown(0.2);
  doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(9).text('AI Workload Rationale: ', { continued: true });
  doc.fillColor('#334155').font('Helvetica').fontSize(9).text(opt.aiWorkloadExplanation);

  doc.fillColor('#065F46').font('Helvetica-Bold').fontSize(8.5).text(`Advantages: ${opt.advantages.join(' | ')}`);
  doc.fillColor('#9A3412').font('Helvetica-Bold').fontSize(8.5).text(`Limitations: ${opt.limitations.join(' | ')}`);
}

export function generateProposalPdfBuffer(params: PdfReportParams): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 45, size: 'A4' });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header Banner
    doc.rect(0, 0, doc.page.width, 86).fill('#050914');
    doc.fillColor('#38BDF8').fontSize(18).font('Helvetica-Bold').text('DATACORE AI', 45, 22);
    doc.fillColor('#E2E8F0').fontSize(10).font('Helvetica').text('Intelligent Data Center Infrastructure & Hardware Recommendation Report', 45, 45);
    doc.fillColor('#94A3B8').fontSize(8.5).text(`Generated: ${params.createdAt}`, 45, 62);

    doc.moveDown(3.2);
    doc.fillColor('#0F172A').fontSize(12).font('Helvetica-Bold').text(`Project: ${params.projectName}`);
    doc.fillColor('#475569').fontSize(10).font('Helvetica').text(`Organization: ${params.companyName} (${params.contactEmail})`);
    doc.moveDown(0.5);

    doc.fillColor('#1E293B').fontSize(9.5).font('Helvetica').text(params.analysis.reasoningSummary);
    doc.moveDown(0.4);

    doc.rect(45, doc.y, doc.page.width - 90, 26).fill('#EFF6FF');
    doc.fillColor('#1D4ED8').fontSize(8.5).font('Helvetica-Bold').text(
      'Data Transparency Notice: Processor & GPU specifications are verified datasheet records (2026-12-22). Prices, monthly kWh, and TCO projections are engineering & market estimates.',
      52,
      doc.y + 6,
      { width: doc.page.width - 104 }
    );
    doc.moveDown(1.5);

    renderOptionSection(doc, params.analysis.optionBudget);
    doc.addPage();
    renderOptionSection(doc, params.analysis.optionBalanced);
    doc.moveDown(0.5);
    renderOptionSection(doc, params.analysis.optionHighPerf);

    doc.end();
  });
}
