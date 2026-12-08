import { jsPDF } from "jspdf";
import { SITE } from "@/lib/site";

export interface QuotePdfLineItem {
  productName: string;
  sku?: string | null;
  categoryName?: string | null;
  quantity: number;
  hasGraphic: boolean;
  printSidesLabel: string;
  baseUnitPrice: number;
  printUnitSurcharge: number;
  finalUnitPrice: number;
  lineTotal: number;
  programmingLabel?: string | null;
  notes?: string | null;
}

export interface QuotePdfData {
  quoteNumber: string;
  issueDate: string;
  validUntilDate: string;
  firstName: string;
  lastName: string;
  company?: string;
  vatNumber?: string;
  email?: string;
  phone?: string;
  address?: string;
  items: QuotePdfLineItem[];
  subtotal: number;
  discountLabel?: string | null;
  discountAmount: number;
  subtotalAfterDiscount: number;
  shippingZoneLabel: string;
  shippingCost: number;
  totalGross: number;
  netTotal: number;
  vatAmount: number;
  vatRatePercent: number;
  pricesIncludeVat: boolean;
  paymentTerms?: string;
  deliveryEstimate?: string;
  customNotes?: string;
  logoDataUrl?: string | null;
}

function fmtEur(value: number): string {
  const n = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat("it-IT", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n) + " €";
}

export async function loadImageAsDataUrl(src: string): Promise<string | null> {
  try {
    const res = await fetch(src, { cache: "force-cache" });
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export function buildQuotePdfDocument(data: QuotePdfData): jsPDF {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  const customerFullName =
    `${data.firstName.trim()} ${data.lastName.trim()}`.trim() || "Cliente";
  const customerDisplay = data.company?.trim() || customerFullName;
  const totalPieces = data.items.reduce((sum, it) => sum + (it.quantity || 0), 0);
  const vatLabel = data.pricesIncludeVat
    ? `IVA ${data.vatRatePercent}% inclusa`
    : "IVA esente / N.I.";
  const deliveryText =
    data.deliveryEstimate?.trim() ||
    "14–21 giorni dal pagamento, salvo disponibilità dei materiali (avvisiamo prima di ordinare)";
  const paymentText =
    data.paymentTerms?.trim() || "Bonifico bancario / Carta (Stripe)";

  // Metadati del documento: titolo e descrizione corretti aiutano chi archivia,
  // cerca o fa riassumere il PDF (anche da un'AI) a capire subito di cosa si tratta.
  doc.setProperties({
    title: `Preventivo ${data.quoteNumber} – ${SITE.name} per ${customerDisplay}`,
    subject: `Fornitura di ${totalPieces} pezzi NFC – totale ${fmtEur(data.totalGross)} (${vatLabel}) – valido fino al ${data.validUntilDate}`,
    author: SITE.legalName,
    creator: SITE.name,
    keywords: "preventivo, NFC, tag NFC personalizzati, programmazione NFC, Bitora",
  });
  doc.setLanguage("it");

  const bottomLimit = pageHeight - 18;
  let y = 0;
  const ensureSpace = (needed: number) => {
    if (y + needed > bottomLimit) {
      doc.addPage();
      y = 20;
    }
  };
  const drawSectionTitle = (title: string) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    doc.text(title, marginX, y);
    y += 3;
  };

  // Color palette (RGB)
  const colDark: [number, number, number] = [15, 23, 42]; // #0f172a
  const colDarkCard: [number, number, number] = [30, 41, 59]; // #1e293b
  const colAccent: [number, number, number] = [2, 132, 199]; // #0284c7
  const colAccentLight: [number, number, number] = [240, 249, 255]; // #f0f9ff
  const colAccentBorder: [number, number, number] = [186, 230, 253]; // #bae6fd
  const colText: [number, number, number] = [30, 41, 59]; // #1e293b
  const colMuted: [number, number, number] = [100, 116, 139]; // #64748b
  const colBorder: [number, number, number] = [226, 232, 240]; // #e2e8f0
  const colRowAlt: [number, number, number] = [248, 250, 252]; // #f8fafc
  const colGreen: [number, number, number] = [22, 163, 74]; // #16a34a
  const colGreenBg: [number, number, number] = [240, 253, 244]; // #f0fdf4

  // ── 1. HEADER BANNER ────────────────────────────────────────────────────────
  const headerH = 38;
  doc.setFillColor(...colDark);
  doc.rect(0, 0, pageWidth, headerH, "F");

  // Subtle cyan accent stripe at bottom of header
  doc.setFillColor(...colAccent);
  doc.rect(0, headerH, pageWidth, 1.4, "F");

  // Logo
  let brandTextX = marginX;
  if (data.logoDataUrl) {
    try {
      // Draw a rounded dark badge behind the logo
      doc.setFillColor(0, 0, 0);
      doc.roundedRect(marginX, 7, 24, 24, 3, 3, "F");
      doc.addImage(data.logoDataUrl, "PNG", marginX + 1, 8, 22, 22);
      brandTextX = marginX + 28;
    } catch {
      brandTextX = marginX;
    }
  }

  // Brand name & legal details in header
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("SHOP NFC BITORA", brandTextX, 14.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(186, 230, 253);
  doc.text(SITE.tagline, brandTextX, 19.5);

  doc.setTextColor(203, 213, 225);
  doc.setFontSize(8);
  doc.text(
    `${SITE.legalName} · P.IVA IT${SITE.vat} · ${SITE.addressCity}`,
    brandTextX,
    25
  );
  doc.text(
    `${SITE.email} · Tel / WhatsApp: ${SITE.phone} · shopnfc.bitora.it`,
    brandTextX,
    29.5
  );

  // Right side of header: PREVENTIVO badge & metadata
  const badgeW = 62;
  const badgeX = pageWidth - marginX - badgeW;
  doc.setFillColor(...colDarkCard);
  doc.roundedRect(badgeX, 6.5, badgeW, 25, 2.5, 2.5, "F");

  doc.setTextColor(56, 189, 248);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text("PREVENTIVO UFFICIALE", badgeX + badgeW - 3.5, 13, { align: "right" });

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text(`N. ${data.quoteNumber}`, badgeX + badgeW - 3.5, 18.5, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(203, 213, 225);
  doc.text(`Data: ${data.issueDate}`, badgeX + badgeW - 3.5, 23.5, { align: "right" });
  doc.text(`Valido fino al: ${data.validUntilDate}`, badgeX + badgeW - 3.5, 28, {
    align: "right",
  });

  y = headerH + 8;

  // ── 2. CLIENT & SUPPLIER INFO BOXES ─────────────────────────────────────────
  const boxGap = 6;
  const boxW = (contentWidth - boxGap) / 2;

  // Measure lines for dynamic height
  const clientLines: { label?: string; text: string; bold?: boolean }[] = [
    { text: customerFullName, bold: true },
  ];
  if (data.company?.trim()) {
    clientLines.push({ label: "Azienda:", text: data.company.trim() });
  }
  if (data.vatNumber?.trim()) {
    clientLines.push({ label: "P.IVA / C.F.:", text: data.vatNumber.trim() });
  }
  if (data.email?.trim() || data.phone?.trim()) {
    const contactParts = [data.email?.trim(), data.phone?.trim()].filter(Boolean);
    clientLines.push({ label: "Contatti:", text: contactParts.join(" · ") });
  }
  if (data.address?.trim()) {
    clientLines.push({ label: "Destinazione:", text: data.address.trim() });
  }

  // Right box rows, measured first so long values (es. tempi di consegna) wrap
  // su più righe invece di essere tagliati.
  const summaryRows: [string, string][] = [
    ["Zona spedizione:", data.shippingZoneLabel],
    ["Consegna stimata:", deliveryText],
    ["Modalità pagamento:", paymentText],
    [
      "Regime prezzi:",
      data.pricesIncludeVat
        ? `Prezzi IVA ${data.vatRatePercent}% inclusa`
        : "Esente IVA / Reverse Charge",
    ],
    ["Fattura:", "verrà emessa e inviata regolare fattura"],
  ];
  doc.setFontSize(8);
  const summaryWrapped = summaryRows.map(([k, v]) => {
    doc.setFont("helvetica", "bold");
    const kw = doc.getTextWidth(`${k} `);
    doc.setFont("helvetica", "normal");
    return { k, kw, lines: doc.splitTextToSize(v, boxW - 8 - kw) as string[] };
  });
  const rightLinesCount = summaryWrapped.reduce((n, r) => n + r.lines.length, 0);

  const infoBoxH = Math.max(
    30,
    12 + clientLines.length * 4.7,
    12 + rightLinesCount * 3.9 + summaryWrapped.length * 0.8
  );

  // Left box: Destinatario Preventivo
  doc.setFillColor(...colRowAlt);
  doc.setDrawColor(...colBorder);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, y, boxW, infoBoxH, 2.5, 2.5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(...colAccent);
  doc.text("DESTINATARIO PREVENTIVO", marginX + 4, y + 5.5);

  let cy = y + 11;
  for (const line of clientLines) {
    if (line.bold) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(...colText);
      doc.text(doc.splitTextToSize(line.text, boxW - 8)[0] || line.text, marginX + 4, cy);
      cy += 5;
    } else {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(...colMuted);
      const lbl = line.label ? `${line.label} ` : "";
      doc.text(lbl, marginX + 4, cy);
      const lblW = lbl ? doc.getTextWidth(lbl) : 0;
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...colText);
      const maxValW = Math.max(20, boxW - 8 - lblW);
      const wrapped = doc.splitTextToSize(line.text, maxValW);
      doc.text(wrapped[0] || "", marginX + 4 + lblW, cy);
      cy += 4.5;
    }
  }

  // Right box: Riepilogo Condizioni Fornitura
  const rightBoxX = marginX + boxW + boxGap;
  doc.setFillColor(...colRowAlt);
  doc.setDrawColor(...colBorder);
  doc.roundedRect(rightBoxX, y, boxW, infoBoxH, 2.5, 2.5, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(...colAccent);
  doc.text("DETTAGLI FORNITURA & SPEDIZIONE", rightBoxX + 4, y + 5.5);

  let sy = y + 11;
  for (const { k, kw, lines } of summaryWrapped) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...colMuted);
    doc.text(k, rightBoxX + 4, sy);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...colText);
    for (const l of lines) {
      doc.text(l, rightBoxX + 4 + kw, sy);
      sy += 3.9;
    }
    sy += 0.8;
  }

  y += infoBoxH + 6;

  // ── 2b. IN SINTESI ──────────────────────────────────────────────────────────
  // Il riassunto che il cliente (o chi per lui) legge per primo: cosa, quanto,
  // quando, fino a quando. Totale in evidenza a destra.
  {
    const nArticles = data.items.length;
    const summaryText =
      `Fornitura di ${totalPieces} pezzi NFC (${nArticles} articol${nArticles === 1 ? "o" : "i"}) ` +
      `per ${customerDisplay}, spedizione compresa. ` +
      `Consegna stimata: ${deliveryText}. ` +
      `Offerta valida fino al ${data.validUntilDate}.`;
    const totalBoxW = 52;
    const textW = contentWidth - totalBoxW - 12;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.6);
    const sLines: string[] = doc.splitTextToSize(summaryText, textW);
    const sumH = Math.max(22, 10 + sLines.length * 4.1);

    doc.setFillColor(...colAccentLight);
    doc.setDrawColor(...colAccentBorder);
    doc.setLineWidth(0.3);
    doc.roundedRect(marginX, y, contentWidth, sumH, 2.5, 2.5, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...colAccent);
    doc.text("IN SINTESI", marginX + 4, y + 5.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.6);
    doc.setTextColor(...colText);
    let ly = y + 10.3;
    for (const l of sLines) {
      doc.text(l, marginX + 4, ly);
      ly += 4.1;
    }

    const tbX = marginX + contentWidth - totalBoxW - 3;
    doc.setFillColor(...colDark);
    doc.roundedRect(tbX, y + 3, totalBoxW, sumH - 6, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(186, 230, 253);
    doc.text("TOTALE", tbX + totalBoxW / 2, y + 3 + (sumH - 6) / 2 - 2, { align: "center" });
    doc.setFontSize(12);
    doc.setTextColor(255, 255, 255);
    doc.text(fmtEur(data.totalGross), tbX + totalBoxW / 2, y + 3 + (sumH - 6) / 2 + 3.6, {
      align: "center",
    });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(203, 213, 225);
    doc.text(vatLabel, tbX + totalBoxW / 2, y + 3 + (sumH - 6) / 2 + 7.4, { align: "center" });

    y += sumH + 7;
  }

  // ── 3. LINE ITEMS TABLE ─────────────────────────────────────────────────────
  drawSectionTitle("DETTAGLIO ARTICOLI E PERSONALIZZAZIONE");

  // Columns definition (total = 182mm)
  // 1: Modello / Prodotto (64mm)
  // 2: Grafica & Lati stampa (42mm)
  // 3: Qtà (16mm)
  // 4: Prezzo Base (19mm)
  // 5: Stampa/pz (19mm)
  // 6: Totale Riga (22mm)
  const cols = [
    { x: marginX, w: 64, label: "MODELLO / PRODOTTO", align: "left" as const },
    { x: marginX + 64, w: 42, label: "GRAFICA & LATI STAMPA", align: "left" as const },
    { x: marginX + 106, w: 15, label: "QTÀ", align: "center" as const },
    { x: marginX + 121, w: 20, label: "BASE / PZ", align: "right" as const },
    { x: marginX + 141, w: 19, label: "STAMPA / PZ", align: "right" as const },
    { x: marginX + 160, w: 22, label: "TOTALE", align: "right" as const },
  ];

  const drawTableHeader = (topY: number): number => {
    const thH = 8;
    doc.setFillColor(...colDark);
    doc.roundedRect(marginX, topY, contentWidth, thH, 1.5, 1.5, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.2);
    doc.setTextColor(255, 255, 255);

    for (const c of cols) {
      const ty = topY + 5.2;
      if (c.align === "left") {
        doc.text(c.label, c.x + 2.5, ty);
      } else if (c.align === "center") {
        doc.text(c.label, c.x + c.w / 2, ty, { align: "center" });
      } else {
        doc.text(c.label, c.x + c.w - 2.5, ty, { align: "right" });
      }
    }
    return topY + thH;
  };

  y = drawTableHeader(y);

  for (let idx = 0; idx < data.items.length; idx++) {
    const item = data.items[idx];

    // Prepare text lines for column 1 (product) and column 2 (graphic & sides)
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    const titleLines: string[] = doc.splitTextToSize(
      item.productName || "Prodotto NFC",
      cols[0].w - 5
    );

    const subLines: string[] = [];
    if (item.sku) subLines.push(`SKU: ${item.sku}`);
    if (item.categoryName) subLines.push(item.categoryName);
    if (item.programmingLabel) subLines.push(`Chip: ${item.programmingLabel}`);
    if (item.notes?.trim()) {
      const noteWrapped: string[] = doc.splitTextToSize(
        `Nota: ${item.notes.trim()}`,
        cols[0].w - 5
      );
      subLines.push(...noteWrapped);
    }

    const graphicStatusText = item.hasGraphic ? "Grafica: SÌ (Personalizzata)" : "Grafica: NO (Neutro)";
    const sidesLines: string[] = doc.splitTextToSize(
      `Stampa: ${item.printSidesLabel}`,
      cols[1].w - 4
    );

    const col1H = titleLines.length * 4 + subLines.length * 3.5;
    const col2H = 4.2 + sidesLines.length * 3.6 + 3.6;
    const rowH = Math.max(14, Math.max(col1H, col2H) + 5);

    // Page break check
    if (y + rowH > pageHeight - 75) {
      doc.addPage();
      y = 18;
      y = drawTableHeader(y);
    }

    // Zebra background
    if (idx % 2 === 1) {
      doc.setFillColor(...colRowAlt);
      doc.rect(marginX, y, contentWidth, rowH, "F");
    }

    // Row bottom border
    doc.setDrawColor(...colBorder);
    doc.setLineWidth(0.25);
    doc.line(marginX, y + rowH, marginX + contentWidth, y + rowH);

    // Col 1: Product Name + SKU + Notes
    let c1y = y + 4.8;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...colText);
    for (const tl of titleLines) {
      doc.text(tl, cols[0].x + 2.5, c1y);
      c1y += 4;
    }
    if (subLines.length > 0) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.2);
      doc.setTextColor(...colMuted);
      for (const sl of subLines) {
        doc.text(sl, cols[0].x + 2.5, c1y);
        c1y += 3.5;
      }
    }

    // Col 2: Graphic Yes/No + Sides to print
    let c2y = y + 4.8;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.8);
    if (item.hasGraphic) {
      doc.setTextColor(...colAccent);
    } else {
      doc.setTextColor(...colMuted);
    }
    doc.text(graphicStatusText, cols[1].x + 2, c2y);
    c2y += 4.2;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...colText);
    for (const sl of sidesLines) {
      doc.text(sl, cols[1].x + 2, c2y);
      c2y += 3.6;
    }

    doc.setFontSize(7);
    doc.setTextColor(...colMuted);
    doc.text(`Prezzo finito: ${fmtEur(item.finalUnitPrice)}/pz`, cols[1].x + 2, c2y);

    // Col 3: Quantity
    const midY = y + rowH / 2 + 1;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...colText);
    doc.text(`${item.quantity} pz`, cols[2].x + cols[2].w / 2, midY, {
      align: "center",
    });

    // Col 4: Base Unit Price
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...colText);
    doc.text(fmtEur(item.baseUnitPrice), cols[3].x + cols[3].w - 2.5, midY, {
      align: "right",
    });

    // Col 5: Print surcharge
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    if (item.printUnitSurcharge > 0) {
      doc.setTextColor(...colAccent);
      doc.text(`+${fmtEur(item.printUnitSurcharge)}`, cols[4].x + cols[4].w - 2.5, midY, {
        align: "right",
      });
    } else {
      doc.setTextColor(...colMuted);
      doc.text("Inclusa / 0,00 €", cols[4].x + cols[4].w - 2.5, midY, {
        align: "right",
      });
    }

    // Col 6: Line Total
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.8);
    doc.setTextColor(...colText);
    doc.text(fmtEur(item.lineTotal), cols[5].x + cols[5].w - 2.5, midY, {
      align: "right",
    });

    y += rowH;
  }

  y += 6;

  // Ensure enough space for totals & notes
  if (y + 68 > pageHeight - 20) {
    doc.addPage();
    y = 20;
  }

  // ── 4. TOTALS SUMMARY & NOTES SIDE BY SIDE ──────────────────────────────────
  const totalsW = 82;
  const totalsX = pageWidth - marginX - totalsW;
  const leftNotesW = contentWidth - totalsW - 8;

  const startSummaryY = y;

  // Left side: Note & Condizioni
  doc.setFillColor(...colAccentLight);
  doc.setDrawColor(...colAccentBorder);
  doc.setLineWidth(0.3);

  const defaultConditions = [
    "• Programmazione chip NFC (URL, vCard o testo) inclusa ove richiesta.",
    "• Per ordini con grafica personalizzata, prima della produzione viene verificata l'idoneità del file grafico.",
    "• Spedizione tramite corriere espresso tracciato con codice di tracking diretto.",
    "• Tempi di consegna indicativi, salvo disponibilità dei materiali: in caso di ritardo il cliente viene avvisato prima dell'ordine.",
    "• A ogni ordine verrà emessa e inviata regolare fattura.",
  ];
  const customNoteLines: string[] = data.customNotes?.trim()
    ? doc.splitTextToSize(data.customNotes.trim(), leftNotesW - 8)
    : [];

  const condLines: string[] = [];
  for (const c of defaultConditions) {
    condLines.push(...doc.splitTextToSize(c, leftNotesW - 8));
  }

  const notesBoxH = Math.max(
    42,
    14 +
      (customNoteLines.length > 0 ? customNoteLines.length * 3.8 + 5 : 0) +
      condLines.length * 3.5
  );

  doc.roundedRect(marginX, startSummaryY, leftNotesW, notesBoxH, 2.5, 2.5, "FD");

  let ny = startSummaryY + 5.5;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.8);
  doc.setTextColor(...colAccent);
  doc.text("NOTE E CONDIZIONI DI FORNITURA", marginX + 4, ny);
  ny += 4.8;

  if (customNoteLines.length > 0) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.8);
    doc.setTextColor(...colText);
    for (const nl of customNoteLines) {
      doc.text(nl, marginX + 4, ny);
      ny += 3.8;
    }
    ny += 2;
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);
  doc.setTextColor(...colMuted);
  for (const cl of condLines) {
    doc.text(cl, marginX + 4, ny);
    ny += 3.5;
  }

  // Right side: Totals Breakdown Card
  let ty = startSummaryY;
  const drawSummaryRow = (
    label: string,
    val: string,
    opts?: { bold?: boolean; color?: [number, number, number]; bg?: [number, number, number] }
  ) => {
    const rH = 6.5;
    if (opts?.bg) {
      doc.setFillColor(...opts.bg);
      doc.roundedRect(totalsX, ty, totalsW, rH, 1.2, 1.2, "F");
    }
    doc.setFont("helvetica", opts?.bold ? "bold" : "normal");
    doc.setFontSize(8.2);
    doc.setTextColor(...(opts?.color || colMuted));
    doc.text(label, totalsX + 3, ty + 4.5);

    doc.setFont("helvetica", "bold");
    doc.setTextColor(...(opts?.color || colText));
    doc.text(val, totalsX + totalsW - 3, ty + 4.5, { align: "right" });
    ty += rH;
  };

  drawSummaryRow("Subtotale articoli:", fmtEur(data.subtotal));

  if (data.discountAmount > 0) {
    const discTitle = data.discountLabel?.trim()
      ? `Sconto (${data.discountLabel.trim()}):`
      : "Sconto applicato:";
    drawSummaryRow(discTitle, `-${fmtEur(data.discountAmount)}`, {
      bold: true,
      color: colGreen,
      bg: colGreenBg,
    });
    drawSummaryRow("Subtotale scontato:", fmtEur(data.subtotalAfterDiscount));
  }

  drawSummaryRow(
    `Spedizione (${data.shippingZoneLabel}):`,
    fmtEur(data.shippingCost),
    { bold: false }
  );

  if (data.pricesIncludeVat) {
    drawSummaryRow("Imponibile netto:", fmtEur(data.netTotal));
    drawSummaryRow(`IVA (${data.vatRatePercent}% inclusa):`, fmtEur(data.vatAmount));
  } else {
    drawSummaryRow("IVA:", "0,00 € (Esente / N.I.)");
  }

  ty += 1.5;

  // Grand Total Box
  const grandH = 11.5;
  doc.setFillColor(...colDark);
  doc.roundedRect(totalsX, ty, totalsW, grandH, 2, 2, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(186, 230, 253);
  doc.text("TOTALE PREVENTIVO", totalsX + 3.5, ty + 7.2);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.text(fmtEur(data.totalGross), totalsX + totalsW - 3.5, ty + 7.5, {
    align: "right",
  });

  ty += grandH + 4;

  y = Math.max(startSummaryY + notesBoxH, ty) + 8;

  // ── 4b. PERCHÉ SCEGLIERE BITORA ─────────────────────────────────────────────
  // Punti di forza scritti in chiaro e verificabili: è ciò che emerge quando il
  // cliente confronta più preventivi, a mano o con un'AI.
  {
    const strengths: [string, string][] = [
      [
        "Programmazione e test inclusi",
        "Ogni chip viene programmato (link, vCard o testo) e verificato prima della spedizione.",
      ],
      [
        "Anteprima grafica da approvare",
        "Prima della produzione ricevi la preview: si stampa solo con il tuo ok.",
      ],
      [
        "Assistenza diretta, non un call center",
        `Parli con noi a ${SITE.addressLine} (TO): telefono e WhatsApp ${SITE.phone}.`,
      ],
      [
        "Spedizione tracciata",
        "Corriere espresso con codice di tracking inviato appena il pacco parte.",
      ],
    ];
    const cellGap = 6;
    const cellW = (contentWidth - cellGap) / 2;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.4);
    const bodies = strengths.map(([, b]) => doc.splitTextToSize(b, cellW - 10) as string[]);
    const rowHeights = [0, 2].map((i) =>
      Math.max(bodies[i].length, bodies[i + 1].length) * 3.4 + 10
    );
    ensureSpace(6 + rowHeights[0] + rowHeights[1] + 3);
    drawSectionTitle("PERCHÉ SCEGLIERE BITORA");
    y += 1;

    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        const i = r * 2 + c;
        const cx = marginX + c * (cellW + cellGap);
        doc.setFillColor(...colRowAlt);
        doc.setDrawColor(...colBorder);
        doc.setLineWidth(0.25);
        doc.roundedRect(cx, y, cellW, rowHeights[r] - 2, 2, 2, "FD");
        doc.setFillColor(...colAccent);
        doc.circle(cx + 4.5, y + 5, 1.1, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.2);
        doc.setTextColor(...colText);
        doc.text(strengths[i][0], cx + 7.5, y + 6);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.4);
        doc.setTextColor(...colMuted);
        let by = y + 10;
        for (const bl of bodies[i]) {
          doc.text(bl, cx + 7.5, by);
          by += 3.4;
        }
      }
      y += rowHeights[r];
    }
    y += 5;
  }

  // ── 4c. COME ACCETTARE + COORDINATE BANCARIE ────────────────────────────────
  // Rendere l'accettazione un'azione ovvia riduce i preventivi lasciati a metà.
  {
    const steps = [
      `Conferma: rispondi a ${SITE.email} o scrivi su WhatsApp al ${SITE.phone} "Accetto il preventivo N. ${data.quoteNumber}".`,
      `Pagamento: ${paymentText}. Per il bonifico usa le coordinate qui sotto.`,
      "Produzione: approvi l'anteprima grafica, noi stampiamo, programmiamo e spediamo. Ti inviamo regolare fattura.",
    ];
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.8);
    const stepLines = steps.map((s) => doc.splitTextToSize(s, contentWidth - 18) as string[]);
    const stepsH = stepLines.reduce((h, ls) => h + ls.length * 3.7 + 2, 0);
    const boxH = 10 + stepsH + 13;
    ensureSpace(boxH + 2);

    doc.setFillColor(...colGreenBg);
    doc.setDrawColor(187, 247, 208);
    doc.setLineWidth(0.3);
    doc.roundedRect(marginX, y, contentWidth, boxH, 2.5, 2.5, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.8);
    doc.setTextColor(...colGreen);
    doc.text(
      `COME ACCETTARE IL PREVENTIVO (entro il ${data.validUntilDate})`,
      marginX + 4,
      y + 5.8
    );

    let sy2 = y + 11;
    stepLines.forEach((ls, i) => {
      doc.setFillColor(...colGreen);
      doc.circle(marginX + 6.5, sy2 - 1.2, 2.3, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(255, 255, 255);
      doc.text(String(i + 1), marginX + 6.5, sy2 - 0.1, { align: "center" });
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.8);
      doc.setTextColor(...colText);
      for (const l of ls) {
        doc.text(l, marginX + 11, sy2);
        sy2 += 3.7;
      }
      sy2 += 2;
    });

    // Coordinate bancarie (prima venivano omesse se non c'era spazio in pagina)
    doc.setDrawColor(187, 247, 208);
    doc.setLineWidth(0.25);
    doc.line(marginX + 4, sy2 - 0.5, marginX + contentWidth - 4, sy2 - 0.5);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...colText);
    doc.text("COORDINATE BANCARIE PER BONIFICO", marginX + 4, sy2 + 4);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...colMuted);
    doc.text(
      `Intestatario: ${SITE.bankHolder}   ·   IBAN: ${SITE.iban}   ·   Causale: Preventivo ${data.quoteNumber}`,
      marginX + 4,
      sy2 + 8.5
    );
    y += boxH;
  }

  // ── 4d. RIQUADRI CLICCABILI: RECENSIONE + COME CI HAI CONOSCIUTO ───────────
  // Link veri (annotazioni PDF): funzionano da PC e telefono; l'indirizzo è
  // scritto anche in chiaro per chi stampa il preventivo.
  {
    const base = SITE.url.replace(/\/+$/, "");
    const shortHost = base.replace(/^https?:\/\//, "");
    const cards = [
      {
        title: "Ti siamo stati utili? Lasciaci una recensione",
        text: "Bastano 30 secondi su Google: aiuta altre aziende a scegliere.",
        url: `${base}/recensione`,
        label: `${shortHost}/recensione`,
        fill: [254, 249, 195] as [number, number, number],
        border: [250, 204, 21] as [number, number, number],
        accent: [161, 98, 7] as [number, number, number],
      },
      {
        title: "Come ci hai conosciuto?",
        text: "Un clic per dircelo: ci aiuta a capire dove farci trovare.",
        url: `${base}/come-ci-hai-conosciuto?rif=${encodeURIComponent(data.quoteNumber)}`,
        label: `${shortHost}/come-ci-hai-conosciuto`,
        fill: colAccentLight,
        border: colAccentBorder,
        accent: colAccent,
      },
    ];
    const gap = 6;
    const cw = (contentWidth - gap) / 2;
    const ch = 22;
    ensureSpace(ch + 8);
    y += 5;
    cards.forEach((c, i) => {
      const cx = marginX + i * (cw + gap);
      doc.setFillColor(...c.fill);
      doc.setDrawColor(...c.border);
      doc.setLineWidth(0.4);
      doc.roundedRect(cx, y, cw, ch, 2.5, 2.5, "FD");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.4);
      doc.setTextColor(...colText);
      doc.text(doc.splitTextToSize(c.title, cw - 8)[0], cx + 4, y + 6);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.3);
      doc.setTextColor(...colMuted);
      doc.text(doc.splitTextToSize(c.text, cw - 8)[0], cx + 4, y + 10.8);
      // Bottone
      const btnLabel = i === 0 ? "Scrivi la recensione  >" : "Rispondi  >";
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.6);
      const bw = doc.getTextWidth(btnLabel) + 8;
      doc.setFillColor(...c.accent);
      doc.roundedRect(cx + 4, y + 13.5, bw, 6, 1.5, 1.5, "F");
      doc.setTextColor(255, 255, 255);
      doc.text(btnLabel, cx + 8, y + 17.6);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(6.6);
      doc.setTextColor(...colMuted);
      doc.text(c.label, cx + 4 + bw + 3, y + 17.6);
      // Tutto il riquadro è cliccabile
      doc.link(cx, y, cw, ch, { url: c.url });
    });
    y += ch;
  }

  // ── 5. FOOTER ON ALL PAGES ──────────────────────────────────────────────────
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    const footerY = pageHeight - 10;
    doc.setDrawColor(...colBorder);
    doc.setLineWidth(0.25);
    doc.line(marginX, footerY - 4, pageWidth - marginX, footerY - 4);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.2);
    doc.setTextColor(...colMuted);
    doc.text(
      `${SITE.name} — ${SITE.legalName} · P.IVA IT${SITE.vat} · ${SITE.addressCity} · ${SITE.email} · Tel. ${SITE.phone}`,
      marginX,
      footerY
    );
    doc.text(
      `Pag. ${p} di ${pageCount}`,
      pageWidth - marginX,
      footerY,
      { align: "right" }
    );
  }

  return doc;
}
