// Multi-page A4 PDF Generator — FinSight Phase 7
// Powered by jsPDF + jsPDF-AutoTable. Works identically in Browser and Node.js!

import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  PAGE,
  PDF_COLORS,
  applyHeadersAndFooters,
  drawGroupedComparisonChart,
  drawHorizontalRiskBars,
  drawSectionHeading,
  drawTableDefaults,
  drawVectorBarChart,
  fillPageBg,
} from './pdfTheme.js';
import { fmtPdfNum } from './reportDataBuilder.js';
import { formatCr } from '../threeStatements.js';

function drawCoverBanner(doc, header) {
  fillPageBg(doc);

  // Top sculpted warm-copper header card
  doc.setFillColor(...PDF_COLORS.copperDark);
  doc.roundedRect(PAGE.marginX, 12, PAGE.contentW, 42, 4, 4, 'F');

  // Subtle decorative warm amber accent stripe on top
  doc.setFillColor(...PDF_COLORS.amber);
  doc.roundedRect(PAGE.marginX, 12, PAGE.contentW, 3.2, 1.5, 1.5, 'F');

  // Brand mark
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(253, 229, 206);
  doc.text('FINSIGHT  •  CORPORATE FINANCIAL & CREDIT INTELLIGENCE', PAGE.marginX + 7, 23);

  // Report title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(...PDF_COLORS.porcelain);
  doc.text(header.reportTitle, PAGE.marginX + 7, 33);

  // Company + FY subtitle
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(249, 225, 207);
  doc.text(
    `${header.companyName} (${header.ticker})  •  ${header.fiscalYear}  •  Units: ${header.currencyNote}`,
    PAGE.marginX + 7,
    41
  );

  // Data source pill
  doc.setFillColor(255, 250, 242);
  doc.roundedRect(PAGE.marginX + 7, 45, 76, 5.8, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.6);
  doc.setTextColor(...PDF_COLORS.copperDark);
  doc.text(header.dataLabel, PAGE.marginX + 10.5, 49);

  // Metadata strip below banner
  doc.setFillColor(...PDF_COLORS.porcelain);
  doc.setDrawColor(...PDF_COLORS.sand);
  doc.setLineWidth(0.3);
  doc.roundedRect(PAGE.marginX, 58, PAGE.contentW, 13, 2.5, 2.5, 'FD');

  const metaCols = [
    { label: 'INDUSTRY', val: header.industry },
    { label: 'LOCATION', val: header.location },
    { label: 'INCORPORATED', val: String(header.incorporationYear) },
    { label: 'GENERATED', val: header.generatedDate },
  ];
  const cw = PAGE.contentW / metaCols.length;
  metaCols.forEach((col, i) => {
    const mx = PAGE.marginX + i * cw + 4.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.1);
    doc.setTextColor(...PDF_COLORS.taupe);
    doc.text(col.label, mx, 63);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...PDF_COLORS.espresso);
    doc.text(String(col.val).slice(0, 26), mx, 68);
  });

  return 78;
}

function addStyledPage(doc) {
  doc.addPage();
  fillPageBg(doc);
  return PAGE.topY;
}

function ensureSpace(doc, currentY, neededH) {
  if (currentY + neededH > PAGE.bottomLimit) {
    return addStyledPage(doc);
  }
  return currentY;
}

function drawKpiRow(doc, y, kpis) {
  const gap = 3.5;
  const cardW = (PAGE.contentW - gap * (kpis.length - 1)) / kpis.length;
  kpis.forEach((kpi, idx) => {
    const x = PAGE.marginX + idx * (cardW + gap);
    doc.setFillColor(...PDF_COLORS.porcelain);
    doc.setDrawColor(...PDF_COLORS.sand);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, cardW, 20, 2.5, 2.5, 'FD');

    doc.setFillColor(...(kpi.accent || PDF_COLORS.copper));
    doc.rect(x, y, cardW, 1.8, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.4);
    doc.setTextColor(...PDF_COLORS.taupe);
    doc.text(kpi.label.toUpperCase(), x + 3.5, y + 6.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(...PDF_COLORS.espresso);
    doc.text(String(kpi.value), x + 3.5, y + 13.5);

    if (kpi.sub) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.3);
      doc.setTextColor(...PDF_COLORS.taupe);
      doc.text(String(kpi.sub).slice(0, 24), x + 3.5, y + 17.8);
    }
  });
  return y + 26;
}

function renderExecutiveSummary(doc, payload) {
  const { header, activeModel, ratioBundle, riskAssessment, trendSeries, findings } = payload;
  let y = drawCoverBanner(doc, header);

  y = drawSectionHeading(doc, y, 'Key Financial Highlights', `Summary metrics for ${header.fiscalYear} (INR Crores)`);
  const s = activeModel.summary;
  y = drawKpiRow(doc, y, [
    { label: 'Revenue', value: fmtPdfNum(s.revenue, ' Cr', 'Rs. '), sub: header.fiscalYear },
    { label: 'EBITDA', value: fmtPdfNum(s.ebitda, ' Cr', 'Rs. '), sub: ratioBundle?.byId?.ebitdaMargin?.formatted || '—' },
    { label: 'EBIT', value: fmtPdfNum(s.ebit, ' Cr', 'Rs. '), sub: ratioBundle?.byId?.ebitMargin?.formatted || '—' },
    { label: 'Net Profit (PAT)', value: fmtPdfNum(s.netProfit, ' Cr', 'Rs. '), sub: ratioBundle?.byId?.netMargin?.formatted || '—' },
  ]);

  y = drawKpiRow(doc, y, [
    { label: 'Total Assets', value: fmtPdfNum(s.totalAssets, ' Cr', 'Rs. '), accent: PDF_COLORS.roast },
    { label: 'Total Debt', value: fmtPdfNum(s.totalDebt, ' Cr', 'Rs. '), accent: PDF_COLORS.roast },
    { label: 'Operating CF', value: fmtPdfNum(s.operatingCashFlow, ' Cr', 'Rs. '), accent: PDF_COLORS.sage },
    {
      label: 'Risk Score',
      value: riskAssessment?.overallScore !== null && riskAssessment?.overallScore !== undefined ? `${riskAssessment.overallScore}/100` : 'N/A',
      sub: riskAssessment?.classification?.label || 'Insufficient Data',
      accent: PDF_COLORS.amber,
    },
  ]);

  // Embedded Vector Chart
  drawVectorBarChart(doc, {
    x: PAGE.marginX,
    y,
    w: 89,
    h: 58,
    title: 'Profitability Snapshot',
    unitLabel: 'INR Cr',
    items: [
      { label: 'Revenue', value: s.revenue, missing: s.revenue === null, color: PDF_COLORS.roast },
      { label: 'EBITDA', value: s.ebitda, missing: s.ebitda === null, color: PDF_COLORS.copper },
      { label: 'EBIT', value: s.ebit, missing: s.ebit === null, color: PDF_COLORS.amber },
      { label: 'PAT', value: s.netProfit, missing: s.netProfit === null, color: PDF_COLORS.sage },
    ],
  });

  drawVectorBarChart(doc, {
    x: PAGE.marginX + 93,
    y,
    w: 89,
    h: 58,
    title: 'Multi-Year Revenue Trend',
    unitLabel: 'INR Cr',
    items: trendSeries.map((pt) => ({
      label: pt.year,
      value: pt.revenue,
      missing: pt.revenue === null,
      color: PDF_COLORS.copper,
    })),
  });
  y += 65;

  // Key Findings
  y = drawSectionHeading(doc, y, 'Executive Key Findings');
  autoTable(doc, {
    ...drawTableDefaults(),
    startY: y,
    head: [['#', 'Key Analytical Finding']],
    body: findings.map((f, i) => [String(i + 1), f]),
    columnStyles: { 0: { cellWidth: 10, halign: 'center', fontStyle: 'bold' } },
  });

  // Page 2: Financial Health Snapshot + Ratio Highlights
  y = addStyledPage(doc);
  y = drawSectionHeading(doc, y, 'Credit Risk & Financial Health Overview', 'Educational rule-based scoring across 5 dimensions');
  if (riskAssessment?.categories?.length) {
    drawHorizontalRiskBars(doc, {
      x: PAGE.marginX,
      y,
      w: PAGE.contentW,
      h: 64,
      title: `Dimension Risk Profile (${riskAssessment.overallScore ?? 'N/A'}/100 • ${riskAssessment.classification.label})`,
      categories: riskAssessment.categories,
    });
    y += 72;
  }

  y = drawSectionHeading(doc, y, 'Core Ratio Summary');
  const ratioSubset = ['currentRatio', 'quickRatio', 'grossMargin', 'ebitdaMargin', 'netMargin', 'roe', 'debtToEquity', 'interestCoverage', 'ocfRatio'];
  const rows = ratioSubset
    .map((id) => ratioBundle?.byId?.[id])
    .filter(Boolean)
    .map((r) => [r.name, r.formatted, r.yoyFormatted, r.healthLabel, r.interpretation]);

  autoTable(doc, {
    ...drawTableDefaults(),
    startY: y,
    head: [['Ratio', 'Value', 'YoY', 'Guideline', 'Interpretation']],
    body: rows,
    columnStyles: {
      1: { halign: 'right', fontStyle: 'bold', cellWidth: 20 },
      2: { halign: 'right', cellWidth: 18 },
      3: { cellWidth: 24 },
    },
  });

  y = (doc.lastAutoTable?.finalY || y) + 10;
  y = ensureSpace(doc, y, 22);
  doc.setFillColor(...PDF_COLORS.copperSoft);
  doc.setDrawColor(...PDF_COLORS.amber);
  doc.roundedRect(PAGE.marginX, y, PAGE.contentW, 16, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.2);
  doc.setTextColor(...PDF_COLORS.copperDark);
  doc.text('DISCLAIMER', PAGE.marginX + 4, y + 5.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...PDF_COLORS.roast);
  doc.text(
    'This report is generated for corporate financial analysis education and portfolio review. Figures are unaudited and credit risk scores do NOT represent formal bank credit ratings or lending approvals.',
    PAGE.marginX + 4,
    y + 10.5,
    { maxWidth: PAGE.contentW - 8 }
  );
}

function renderFinancialStatements(doc, payload) {
  const { header, activeModel, assumptions } = payload;
  let y = drawCoverBanner(doc, header);

  const fmtLine = (v) => (v === null || v === undefined ? 'Missing' : formatCr(v));
  const inc = activeModel.income.lines;
  const bal = activeModel.balance.lines;
  const cf = activeModel.cashFlow.lines;

  y = drawSectionHeading(doc, y, '1. Income Statement', `Values in INR Crores • Status: ${activeModel.income.validation.status.toUpperCase()}`);
  autoTable(doc, {
    ...drawTableDefaults(),
    startY: y,
    head: [['Line Item', 'Amount (INR Cr)', 'Type / Formula']],
    body: [
      ['Revenue', fmtLine(inc.revenue), 'Input'],
      ['Cost of Goods Sold', fmtLine(inc.cogs), 'Input'],
      ['Gross Profit', fmtLine(inc.grossProfit), 'Calculated (Rev - COGS)'],
      ['Other Operating Income', fmtLine(inc.otherOperatingIncome), 'Input'],
      ['Operating Expenses', fmtLine(inc.operatingExpenses), 'Input'],
      ['EBITDA', fmtLine(inc.ebitda), 'Calculated (GP + Other Inc - OpEx)'],
      ['Depreciation & Amortization', fmtLine(inc.depreciation), 'Input'],
      ['EBIT (Operating Profit)', fmtLine(inc.ebit), 'Calculated (EBITDA - D&A)'],
      ['Finance Costs / Interest', fmtLine(inc.financeCosts), 'Input'],
      ['Profit Before Tax (PBT)', fmtLine(inc.pbt), 'Calculated (EBIT - Finance Costs)'],
      ['Tax Expense (Accrual)', fmtLine(inc.taxExpense), 'Input'],
      ['Net Profit After Tax (PAT)', fmtLine(inc.pat), 'Calculated (PBT - Tax)'],
    ],
    columnStyles: { 1: { halign: 'right', fontStyle: 'bold', cellWidth: 34 }, 2: { cellWidth: 62 } },
  });

  // Page 2: Balance Sheet
  y = addStyledPage(doc);
  y = drawSectionHeading(
    doc,
    y,
    '2. Balance Sheet',
    activeModel.balance.isBalanced === true
      ? 'Accounting Identity Check: BALANCED (Diff: INR 0.00 Cr)'
      : activeModel.balance.isBalanced === false
      ? `Accounting Identity Check: UNBALANCED (Diff: INR ${formatCr(activeModel.balance.balanceDiff)} Cr)`
      : 'Accounting Identity Check: Incomplete line items'
  );
  autoTable(doc, {
    ...drawTableDefaults(),
    startY: y,
    head: [['Balance Sheet Line Item', 'Amount (INR Cr)', 'Section']],
    body: [
      ['Cash & Cash Equivalents', fmtLine(bal.cashAndEquivalents), 'Current Assets'],
      ['Accounts Receivable', fmtLine(bal.accountsReceivable), 'Current Assets'],
      ['Inventory', fmtLine(bal.inventory), 'Current Assets'],
      ['Other Current Assets', fmtLine(bal.otherCurrentAssets), 'Current Assets'],
      ['Total Current Assets', fmtLine(bal.totalCurrentAssets), 'Subtotal'],
      ['Property, Plant & Equipment', fmtLine(bal.ppe), 'Non-Current Assets'],
      ['Intangible Assets', fmtLine(bal.intangibleAssets), 'Non-Current Assets'],
      ['Other Non-Current Assets', fmtLine(bal.otherNonCurrentAssets), 'Non-Current Assets'],
      ['Total Non-Current Assets', fmtLine(bal.totalNonCurrentAssets), 'Subtotal'],
      ['TOTAL ASSETS', fmtLine(bal.totalAssets), 'Total Assets'],
      ['Accounts Payable', fmtLine(bal.accountsPayable), 'Current Liabilities'],
      ['Short-term Borrowings', fmtLine(bal.shortTermBorrowings), 'Current Liabilities'],
      ['Other Current Liabilities', fmtLine(bal.otherCurrentLiabilities), 'Current Liabilities'],
      ['Total Current Liabilities', fmtLine(bal.totalCurrentLiabilities), 'Subtotal'],
      ['Long-term Debt', fmtLine(bal.longTermDebt), 'Non-Current Liabilities'],
      ['Other Non-Current Liabilities', fmtLine(bal.otherNonCurrentLiabilities), 'Non-Current Liabilities'],
      ['Total Liabilities', fmtLine(bal.totalLiabilities), 'Total Liabilities'],
      ['Share Capital', fmtLine(bal.shareCapital), 'Equity'],
      ['Retained Earnings', fmtLine(bal.retainedEarnings), 'Equity'],
      ['Other Equity', fmtLine(bal.otherEquity), 'Equity'],
      ["Total Shareholders' Equity", fmtLine(bal.totalEquity), 'Total Equity'],
      ['TOTAL LIABILITIES & EQUITY', fmtLine(bal.totalLiabilitiesAndEquity), 'Check (= Assets)'],
    ],
    columnStyles: { 1: { halign: 'right', fontStyle: 'bold', cellWidth: 34 }, 2: { cellWidth: 46 } },
  });

  // Page 3: Cash Flow & Validation Disclosures
  y = addStyledPage(doc);
  y = drawSectionHeading(
    doc,
    y,
    '3. Cash Flow Statement (Indirect Method)',
    activeModel.cashFlow.isCashReconciled === true
      ? 'Cash Reconciliation: MATCHED to Balance Sheet Cash'
      : activeModel.cashFlow.isCashReconciled === false
      ? `Cash Reconciliation: VARIANCE of INR ${formatCr(activeModel.cashFlow.cashDiff)} Cr`
      : 'Cash Reconciliation: Incomplete inputs'
  );
  autoTable(doc, {
    ...drawTableDefaults(),
    startY: y,
    head: [['Cash Flow Line Item', 'Amount (INR Cr)', 'Activity']],
    body: [
      ['Net Profit Before Tax (Accrual)', fmtLine(cf.profitBeforeTax), 'Operating'],
      ['Depreciation & Amortization', fmtLine(cf.depreciation), 'Operating'],
      ['Changes in Working Capital', fmtLine(cf.workingCapitalChanges), 'Operating'],
      ['Taxes Paid (Cash Outflow)', fmtLine(cf.taxesPaid), 'Operating (Cash)'],
      ['Net Cash from Operating Activities (OCF)', fmtLine(cf.ocf), 'Subtotal'],
      ['Capital Expenditure (Outflow)', fmtLine(cf.capex), 'Investing'],
      ['Purchase / Sale of Investments', fmtLine(cf.investmentsNet), 'Investing'],
      ['Other Investing Activities', fmtLine(cf.otherInvesting), 'Investing'],
      ['Net Cash from Investing Activities (ICF)', fmtLine(cf.icf), 'Subtotal'],
      ['Borrowings Raised', fmtLine(cf.borrowingsRaised), 'Financing'],
      ['Debt Repaid (Outflow)', fmtLine(cf.debtRepaid), 'Financing'],
      ['Equity Issued', fmtLine(cf.equityIssued), 'Financing'],
      ['Dividends Paid (Outflow)', fmtLine(cf.dividendsPaid), 'Financing'],
      ['Net Cash from Financing Activities (FCF)', fmtLine(cf.fcf), 'Subtotal'],
      ['Net Change in Cash', fmtLine(cf.netChangeInCash), 'Reconciliation'],
      ['Opening Cash & Equivalents', fmtLine(cf.openingCash), 'Reconciliation'],
      ['CLOSING CASH & EQUIVALENTS', fmtLine(cf.closingCash), 'Reconciliation'],
    ],
    columnStyles: { 1: { halign: 'right', fontStyle: 'bold', cellWidth: 34 }, 2: { cellWidth: 36 } },
  });

  y = (doc.lastAutoTable?.finalY || y) + 9;
  y = drawSectionHeading(doc, y, 'Accounting Assumptions & Validation Disclosures');
  const discRows = [
    ...activeModel.income.validation.errors.map((e) => ['Income Error', e]),
    ...activeModel.balance.validation.errors.map((e) => ['Balance Error', e]),
    ...activeModel.cashFlow.validation.errors.map((e) => ['Cash Flow Error', e]),
    ...activeModel.income.validation.warnings.map((w) => ['Income Note', w]),
    ...activeModel.balance.validation.warnings.map((w) => ['Balance Note', w]),
    ...activeModel.cashFlow.validation.warnings.map((w) => ['Cash Flow Note', w]),
    ...assumptions.map((a) => ['Assumption', a]),
  ];
  autoTable(doc, {
    ...drawTableDefaults(),
    startY: y,
    head: [['Category', 'Disclosure / Note']],
    body: discRows,
    columnStyles: { 0: { cellWidth: 32, fontStyle: 'bold' } },
  });
}

function renderRatioAnalysis(doc, payload) {
  const { header, ratioBundle, ratioNotes } = payload;
  let y = drawCoverBanner(doc, header);

  const counts = ratioBundle?.counts || {};
  y = drawKpiRow(doc, y, [
    { label: 'Total Ratios', value: String(ratioBundle?.ratios?.length || 0), sub: '5 Categories' },
    { label: 'Healthy', value: String(counts.healthy || 0), accent: PDF_COLORS.sage },
    { label: 'Moderate', value: String(counts.moderate || 0), accent: PDF_COLORS.ochre },
    { label: 'Concerning / N/A', value: `${counts.concerning || 0} / ${(counts.unavailable || 0) + (counts.notApplicable || 0)}`, accent: PDF_COLORS.terracotta },
  ]);

  y = drawSectionHeading(doc, y, 'Complete 17 Financial Ratios Schedule', 'Actual values, formulas, YoY deltas, basis & illustrative guidelines');

  const body = (ratioBundle?.ratios || []).map((r) => [
    r.name,
    r.category === 'cashFlow' ? 'Cash Flow' : r.category.charAt(0).toUpperCase() + r.category.slice(1),
    r.formatted,
    r.yoyFormatted,
    r.basis === 'average' ? 'Avg' : r.basis === 'closing-fallback' ? 'Closing*' : r.basis === 'missing' ? 'Missing' : 'Point',
    r.healthLabel,
    r.formula,
  ]);

  autoTable(doc, {
    ...drawTableDefaults(),
    startY: y,
    head: [['Ratio', 'Category', 'Value', 'YoY', 'Basis', 'Status', 'Formula']],
    body,
    columnStyles: {
      2: { halign: 'right', fontStyle: 'bold', cellWidth: 18 },
      3: { halign: 'right', cellWidth: 15 },
      4: { cellWidth: 15 },
      5: { cellWidth: 22 },
      6: { cellWidth: 50, fontSize: 6.7 },
    },
  });

  // Page 2: Detailed Interpretations & Methodology
  y = addStyledPage(doc);
  y = drawSectionHeading(doc, y, 'Detailed Interpretations & Assumptions');
  autoTable(doc, {
    ...drawTableDefaults(),
    startY: y,
    head: [['Ratio', 'Interpretation', 'Assumptions / Limitations']],
    body: (ratioBundle?.ratios || []).map((r) => [
      r.name,
      r.interpretation,
      [r.basisNote, r.assumption, r.status !== 'ok' ? r.statusMessage : ''].filter(Boolean).join(' ') || 'Standard formula',
    ]),
    columnStyles: { 0: { cellWidth: 36, fontStyle: 'bold' } },
  });

  y = (doc.lastAutoTable?.finalY || y) + 9;
  y = ensureSpace(doc, y, 42);
  y = drawSectionHeading(doc, y, 'Methodology & Threshold Disclaimer');
  autoTable(doc, {
    ...drawTableDefaults(),
    startY: y,
    head: [['Note']],
    body: ratioNotes.map((n) => [n]),
  });
}

function renderCreditRisk(doc, payload) {
  const { header, riskAssessment, riskDimensions, riskNotes, riskHistory } = payload;
  let y = drawCoverBanner(doc, header);

  y = drawKpiRow(doc, y, [
    {
      label: 'Overall Risk Score',
      value: riskAssessment?.overallScore !== null && riskAssessment?.overallScore !== undefined ? `${riskAssessment.overallScore} / 100` : 'N/A',
      sub: 'Higher = Riskier',
    },
    { label: 'Classification', value: riskAssessment?.classification?.label || 'Insufficient Data', accent: PDF_COLORS.copperDark },
    { label: 'Weight Coverage', value: `${riskAssessment?.coveragePct || 0}%`, sub: riskAssessment?.partialCoverage ? 'Renormalized' : 'Full coverage', accent: PDF_COLORS.sage },
    { label: 'Alerts Triggered', value: String(riskAssessment?.alerts?.length || 0), accent: PDF_COLORS.terracotta },
  ]);

  if (riskAssessment?.categories?.length) {
    drawHorizontalRiskBars(doc, {
      x: PAGE.marginX,
      y,
      w: PAGE.contentW,
      h: 62,
      title: 'Five-Dimension Risk Score Breakdown (0–100)',
      categories: riskAssessment.categories,
    });
    y += 69;
  }

  y = drawSectionHeading(doc, y, 'Weighted Dimension Contributions');
  autoTable(doc, {
    ...drawTableDefaults(),
    startY: y,
    head: [['Dimension', 'Weight', 'Score', 'Contribution (pts)', 'Classification']],
    body: (riskAssessment?.categories || []).map((c) => [
      c.label,
      `${c.weightPct}%`,
      c.score !== null ? `${c.score}/100` : 'Insufficient',
      c.contribution !== null ? `+${c.contribution.toFixed(1)}` : '—',
      c.classification.label,
    ]),
    columnStyles: {
      1: { halign: 'right', cellWidth: 20 },
      2: { halign: 'right', fontStyle: 'bold', cellWidth: 24 },
      3: { halign: 'right', fontStyle: 'bold', cellWidth: 28 },
    },
  });

  // Page 2: Alerts, Drivers, Historical Trend & Methodology
  y = addStyledPage(doc);
  y = drawSectionHeading(doc, y, 'Key Risk Alerts & Recommendations');
  const alertRows = [
    ...(riskAssessment?.alerts || []).map((a) => [`Alert (${a.severity.toUpperCase()})`, `${a.title}: ${a.detail}`]),
    ...(riskAssessment?.recommendations || []).map((r) => [`Action (${r.priority})`, `${r.title}: ${r.action}`]),
  ];
  autoTable(doc, {
    ...drawTableDefaults(),
    startY: y,
    head: [['Type', 'Details']],
    body: alertRows.length ? alertRows : [['Info', 'No alerts generated.']],
    columnStyles: { 0: { cellWidth: 36, fontStyle: 'bold' } },
  });

  y = (doc.lastAutoTable?.finalY || y) + 9;
  if (riskHistory?.length) {
    y = ensureSpace(doc, y, 54);
    drawVectorBarChart(doc, {
      x: PAGE.marginX,
      y,
      w: PAGE.contentW,
      h: 48,
      title: 'Historical Risk Score Trend (Lower = Safer)',
      unitLabel: '0–100',
      items: riskHistory.map((h) => ({
        label: h.year,
        value: h.score,
        missing: h.score === null,
        color: PDF_COLORS.copper,
      })),
    });
    y += 55;
  }

  y = ensureSpace(doc, y, 48);
  y = drawSectionHeading(doc, y, 'Scoring Weights & Educational-Use Disclaimer');
  autoTable(doc, {
    ...drawTableDefaults(),
    startY: y,
    head: [['Dimension', 'Weight', 'Underlying Ratios']],
    body: riskDimensions.map((d) => [
      d.label,
      `${Math.round(d.weight * 100)}%`,
      d.metrics.map((m) => `${m.ratioId} (${Math.round(m.weight * 100)}%)`).join(', '),
    ]),
  });

  y = (doc.lastAutoTable?.finalY || y) + 6;
  autoTable(doc, {
    ...drawTableDefaults(),
    startY: y,
    head: [['Methodology & Disclaimer']],
    body: riskNotes.map((n) => [n]),
  });
}

function renderScenarioComparison(doc, payload) {
  const { header, scenarios = [], scenarioNotes = [] } = payload;
  let y = drawCoverBanner(doc, header);

  const supported = scenarios.filter((s) => s.result?.supported);
  if (supported.length === 0) {
    y = drawSectionHeading(doc, y, 'Scenario Comparison Unavailable');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...PDF_COLORS.roast);
    doc.text(
      'Complete all three financial statement sections (Income Statement, Balance Sheet, Cash Flow) for this year to simulate and compare scenarios.',
      PAGE.marginX,
      y + 4,
      { maxWidth: PAGE.contentW }
    );
    return;
  }

  const base = supported.find((s) => s.id === 'base')?.result;
  const opt = supported.find((s) => s.id === 'optimistic')?.result;

  if (base && opt) {
    drawGroupedComparisonChart(doc, {
      x: PAGE.marginX,
      y,
      w: PAGE.contentW,
      h: 56,
      title: 'Base vs Optimistic Case Performance (INR Crores)',
      groups: [
        { label: 'Revenue', a: base.simulatedModel.income.lines.revenue, b: opt.simulatedModel.income.lines.revenue },
        { label: 'EBITDA', a: base.simulatedModel.income.lines.ebitda, b: opt.simulatedModel.income.lines.ebitda },
        { label: 'EBIT', a: base.simulatedModel.income.lines.ebit, b: opt.simulatedModel.income.lines.ebit },
        { label: 'PAT', a: base.simulatedModel.income.lines.pat, b: opt.simulatedModel.income.lines.pat },
        { label: 'OCF', a: base.simulatedModel.cashFlow.lines.ocf, b: opt.simulatedModel.cashFlow.lines.ocf },
      ],
    });
    y += 63;
  }

  y = drawSectionHeading(doc, y, 'Scenario Performance & Risk Comparison');
  autoTable(doc, {
    ...drawTableDefaults(),
    startY: y,
    head: [['Scenario', 'Revenue', 'EBITDA', 'EBIT', 'PAT', 'Risk Score', 'BS Diff', 'CF Diff']],
    body: supported.map(({ label, result: r }) => [
      label,
      formatCr(r.simulatedModel.income.lines.revenue),
      formatCr(r.simulatedModel.income.lines.ebitda),
      formatCr(r.simulatedModel.income.lines.ebit),
      formatCr(r.simulatedModel.income.lines.pat),
      r.simulatedRisk.overallScore !== null
        ? `${r.simulatedRisk.overallScore} (${r.simulatedRisk.classification.label})`
        : 'N/A',
      formatCr(r.simulatedModel.balance.balanceDiff),
      formatCr(r.simulatedModel.cashFlow.cashDiff),
    ]),
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right', fontStyle: 'bold' },
      6: { halign: 'right' },
      7: { halign: 'right' },
    },
  });

  // Page 2: Key Ratio Changes + Modelling Assumptions
  y = addStyledPage(doc);
  y = drawSectionHeading(doc, y, 'Key Ratio Changes Across Scenarios');
  const keyRatioIds = ['currentRatio', 'quickRatio', 'ebitdaMargin', 'netMargin', 'roe', 'debtToEquity', 'interestCoverage', 'ocfRatio'];
  autoTable(doc, {
    ...drawTableDefaults(),
    startY: y,
    head: [['Ratio', ...supported.map((s) => s.label)]],
    body: keyRatioIds.map((id) => {
      const name = supported[0].result.simulatedRatioBundle.byId[id]?.name || id;
      return [name, ...supported.map((s) => s.result.simulatedRatioBundle.byId[id]?.formatted || 'N/A')];
    }),
  });

  y = (doc.lastAutoTable?.finalY || y) + 9;
  y = drawSectionHeading(doc, y, 'Modelling Assumptions & Double-Entry Proof');
  autoTable(doc, {
    ...drawTableDefaults(),
    startY: y,
    head: [['Assumption']],
    body: scenarioNotes.map((n) => [n]),
  });
}

/**
 * Generates an A4 jsPDF document instance from a validated report payload.
 * Returns { doc, filename, pageCount }.
 */
export function generateReportPdfDocument(payload) {
  if (!payload || !payload.valid) {
    throw new Error(payload?.error || 'Cannot generate PDF from an invalid report payload.');
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  switch (payload.header.reportId) {
    case 'executive-summary':
      renderExecutiveSummary(doc, payload);
      break;
    case 'financial-statements':
      renderFinancialStatements(doc, payload);
      break;
    case 'ratio-analysis':
      renderRatioAnalysis(doc, payload);
      break;
    case 'credit-risk':
      renderCreditRisk(doc, payload);
      break;
    case 'scenario-comparison':
      renderScenarioComparison(doc, payload);
      break;
    default:
      renderExecutiveSummary(doc, payload);
  }

  applyHeadersAndFooters(doc, payload.header);

  return {
    doc,
    filename: payload.header.filename,
    pageCount: doc.getNumberOfPages(),
  };
}

/**
 * Browser helper: generates and triggers download of the PDF file.
 */
export function downloadReportPdf(payload) {
  const { doc, filename, pageCount } = generateReportPdfDocument(payload);
  doc.save(filename);
  const blob = doc.output('blob');
  return { filename, pageCount, sizeBytes: blob.size };
}
