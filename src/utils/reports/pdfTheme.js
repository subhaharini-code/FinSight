// FinSight Warm Luxury Light Theme tokens & pure-vector chart helpers for jsPDF A4 output.
// Works identically in Browser and Node.js (zero canvas/DOM dependencies!).

export const PDF_COLORS = {
  ivory: [250, 246, 241],        // #FAF6F1
  porcelain: [255, 253, 250],    // #FFFDFA
  parchment: [244, 236, 226],    // #F4ECE2
  linen: [240, 230, 216],        // #F0E6D8
  sand: [228, 214, 197],         // #E4D6C5
  copper: [194, 99, 47],         // #C2632F
  copperDark: [148, 66, 27],     // #94421B
  copperSoft: [253, 243, 236],   // #FDF3EC
  amber: [216, 130, 75],         // #D8824B
  espresso: [43, 27, 18],        // #2B1B12
  roast: [83, 55, 40],           // #533728
  taupe: [135, 109, 93],         // #876D5D
  sage: [47, 111, 78],           // #2F6F4E
  sageSoft: [235, 244, 238],     // #EBF4EE
  ochre: [180, 118, 25],         // #B47619
  ochreSoft: [252, 243, 226],    // #FCF3E2
  terracotta: [177, 61, 46],     // #B13D2E
  terracottaSoft: [250, 236, 233], // #FAECE9
};

export const PAGE = {
  width: 210, // A4 mm
  height: 297,
  marginX: 14,
  contentW: 182,
  topY: 24,
  bottomLimit: 276,
};

export function fillPageBg(doc) {
  doc.setFillColor(...PDF_COLORS.ivory);
  doc.rect(0, 0, PAGE.width, PAGE.height, 'F');
}

export function drawSectionHeading(doc, y, title, subtitle = '') {
  doc.setFillColor(...PDF_COLORS.copper);
  doc.roundedRect(PAGE.marginX, y, 2.6, subtitle ? 9.5 : 6.2, 1, 1, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(...PDF_COLORS.espresso);
  doc.text(title, PAGE.marginX + 5.5, y + 4.8);
  if (subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...PDF_COLORS.taupe);
    doc.text(subtitle, PAGE.marginX + 5.5, y + 8.8);
    return y + 13;
  }
  return y + 9.5;
}

export function drawVectorBarChart(doc, { x, y, w, h, title, items, unitLabel = 'INR Cr' }) {
  // Card background
  doc.setFillColor(...PDF_COLORS.porcelain);
  doc.setDrawColor(...PDF_COLORS.sand);
  doc.setLineWidth(0.3);
  doc.roundedRect(x, y, w, h, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(...PDF_COLORS.espresso);
  doc.text(title, x + 5, y + 7);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...PDF_COLORS.taupe);
  doc.text(unitLabel, x + w - 5, y + 7, { align: 'right' });

  const chartX = x + 10;
  const chartY = y + 14;
  const chartW = w - 16;
  const chartH = h - 24;

  const validVals = items.map((it) => (Number.isFinite(it.value) ? it.value : 0));
  const maxVal = Math.max(1, ...validVals.map((v) => Math.abs(v))) * 1.15;

  // Baseline gridlines
  doc.setDrawColor(...PDF_COLORS.linen);
  doc.setLineWidth(0.25);
  for (let i = 0; i <= 3; i += 1) {
    const gy = chartY + (chartH * i) / 3;
    doc.line(chartX, gy, chartX + chartW, gy);
  }

  const slotW = chartW / Math.max(1, items.length);
  const barW = Math.min(18, slotW * 0.56);

  items.forEach((it, idx) => {
    const cx = chartX + idx * slotW + slotW / 2;
    const val = Number.isFinite(it.value) ? it.value : 0;
    const barH = (Math.abs(val) / maxVal) * (chartH - 3);
    const barColor = it.missing
      ? PDF_COLORS.sand
      : it.color || (idx % 2 === 0 ? PDF_COLORS.copper : PDF_COLORS.roast);

    doc.setFillColor(...barColor);
    if (barH > 0.5) {
      doc.roundedRect(cx - barW / 2, chartY + chartH - barH, barW, barH, 1.2, 1.2, 'F');
    }

    // Value label
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(...PDF_COLORS.espresso);
    const txt = it.missing ? 'N/A' : Number(val).toFixed(1);
    doc.text(txt, cx, chartY + chartH - barH - 1.8, { align: 'center' });

    // X label
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(...PDF_COLORS.taupe);
    doc.text(String(it.label).slice(0, 12), cx, chartY + chartH + 4.8, { align: 'center' });
  });
}

export function drawHorizontalRiskBars(doc, { x, y, w, h, title, categories = [] }) {
  doc.setFillColor(...PDF_COLORS.porcelain);
  doc.setDrawColor(...PDF_COLORS.sand);
  doc.setLineWidth(0.3);
  doc.roundedRect(x, y, w, h, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(...PDF_COLORS.espresso);
  doc.text(title, x + 5, y + 7);

  let rowY = y + 14;
  const barX = x + 46;
  const barW = w - 68;

  categories.forEach((cat) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...PDF_COLORS.roast);
    doc.text(cat.label, x + 5, rowY + 3.2);

    // Track
    doc.setFillColor(...PDF_COLORS.linen);
    doc.roundedRect(barX, rowY, barW, 4.2, 1.5, 1.5, 'F');

    const score = cat.score;
    if (score !== null && score !== undefined) {
      const fillCol =
        score <= 20
          ? PDF_COLORS.sage
          : score <= 40
          ? PDF_COLORS.ochre
          : score <= 60
          ? PDF_COLORS.copper
          : PDF_COLORS.terracotta;
      doc.setFillColor(...fillCol);
      doc.roundedRect(barX, rowY, Math.max(1.5, (score / 100) * barW), 4.2, 1.5, 1.5, 'F');
      doc.setTextColor(...PDF_COLORS.espresso);
      doc.text(`${score}/100`, x + w - 5, rowY + 3.2, { align: 'right' });
    } else {
      doc.setTextColor(...PDF_COLORS.ochre);
      doc.text('N/A', x + w - 5, rowY + 3.2, { align: 'right' });
    }

    rowY += 9;
  });
}

export function drawGroupedComparisonChart(doc, { x, y, w, h, title, groups = [] }) {
  doc.setFillColor(...PDF_COLORS.porcelain);
  doc.setDrawColor(...PDF_COLORS.sand);
  doc.setLineWidth(0.3);
  doc.roundedRect(x, y, w, h, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(...PDF_COLORS.espresso);
  doc.text(title, x + 5, y + 7);

  // Legend
  doc.setFillColor(...PDF_COLORS.roast);
  doc.rect(x + w - 42, y + 4.2, 3.2, 3.2, 'F');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.6);
  doc.setTextColor(...PDF_COLORS.taupe);
  doc.text('Base', x + w - 37.5, y + 6.9);

  doc.setFillColor(...PDF_COLORS.copper);
  doc.rect(x + w - 25, y + 4.2, 3.2, 3.2, 'F');
  doc.text('Optimistic', x + w - 20.5, y + 6.9);

  const chartX = x + 10;
  const chartY = y + 14;
  const chartW = w - 16;
  const chartH = h - 24;

  const allVals = groups.flatMap((g) => [g.a ?? 0, g.b ?? 0]);
  const maxVal = Math.max(1, ...allVals.map((v) => Math.abs(v))) * 1.18;

  doc.setDrawColor(...PDF_COLORS.linen);
  doc.setLineWidth(0.25);
  for (let i = 0; i <= 3; i += 1) {
    const gy = chartY + (chartH * i) / 3;
    doc.line(chartX, gy, chartX + chartW, gy);
  }

  const slotW = chartW / Math.max(1, groups.length);
  const pairW = Math.min(9, slotW * 0.28);

  groups.forEach((g, idx) => {
    const cx = chartX + idx * slotW + slotW / 2;
    const hA = (Math.max(0, g.a ?? 0) / maxVal) * (chartH - 3);
    const hB = (Math.max(0, g.b ?? 0) / maxVal) * (chartH - 3);

    doc.setFillColor(...PDF_COLORS.roast);
    if (hA > 0.5) doc.roundedRect(cx - pairW - 0.7, chartY + chartH - hA, pairW, hA, 0.8, 0.8, 'F');

    doc.setFillColor(...PDF_COLORS.copper);
    if (hB > 0.5) doc.roundedRect(cx + 0.7, chartY + chartH - hB, pairW, hB, 0.8, 0.8, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(...PDF_COLORS.taupe);
    doc.text(g.label, cx, chartY + chartH + 4.8, { align: 'center' });
  });
}

export function drawTableDefaults() {
  return {
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.6,
      cellPadding: { top: 2.3, bottom: 2.3, left: 3, right: 3 },
      textColor: PDF_COLORS.espresso,
      lineColor: PDF_COLORS.sand,
      lineWidth: 0.2,
      valign: 'middle',
    },
    headStyles: {
      fillColor: PDF_COLORS.linen,
      textColor: PDF_COLORS.espresso,
      fontStyle: 'bold',
      fontSize: 7.4,
    },
    alternateRowStyles: {
      fillColor: [252, 248, 243],
    },
    margin: { left: PAGE.marginX, right: PAGE.marginX, top: PAGE.topY, bottom: 22 },
  };
}

export function applyHeadersAndFooters(doc, header) {
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i += 1) {
    doc.setPage(i);

    // Running header on pages 2+
    if (i > 1) {
      doc.setFillColor(...PDF_COLORS.parchment);
      doc.rect(0, 0, PAGE.width, 13, 'F');
      doc.setDrawColor(...PDF_COLORS.sand);
      doc.setLineWidth(0.3);
      doc.line(PAGE.marginX, 13, PAGE.width - PAGE.marginX, 13);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(...PDF_COLORS.copperDark);
      doc.text('FinSight', PAGE.marginX, 8.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...PDF_COLORS.taupe);
      doc.text(
        `  |  ${header.companyName}  •  ${header.reportTitle}  (${header.fiscalYear})`,
        PAGE.marginX + 13,
        8.5
      );
    }

    // Footer on every page
    doc.setDrawColor(...PDF_COLORS.sand);
    doc.setLineWidth(0.25);
    doc.line(PAGE.marginX, PAGE.height - 14, PAGE.width - PAGE.marginX, PAGE.height - 14);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(...PDF_COLORS.taupe);
    doc.text(
      `FinSight Corporate Financial Analysis  •  ${header.dataLabel}  •  Generated ${header.generatedDate}`,
      PAGE.marginX,
      PAGE.height - 9.2
    );
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...PDF_COLORS.roast);
    doc.text(`Page ${i} of ${total}`, PAGE.width - PAGE.marginX, PAGE.height - 9.2, {
      align: 'right',
    });
  }
}
