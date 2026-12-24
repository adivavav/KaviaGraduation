export interface ExportBookingRow {
  reference_code: string;
  preferred_date: string;
  time_slot_label: string;
  full_name: string;
  city: string;
  campus: string;
  session_type: string;
  status: string;
  package_price: number;
  addon_amount: number;
  discount_amount: number;
  total_bill: number;
  amount_paid: number;
  remaining_balance: number;
  payment_status: string;
  payment_method: string | null;
}

export interface ExportPackageSummary {
  package_name: string;
  order_count: number;
  gross_revenue: number;
  collected: number;
  outstanding: number;
}

export interface ExportFinanceEntry {
  entry_date: string;
  type: "income" | "expense";
  category: string;
  title: string;
  amount: number;
  payment_method: string | null;
  notes: string | null;
}

const SESSION_STATUS_ID: Record<string, string> = {
  pending: "Menunggu",
  confirmed: "Terkonfirmasi",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

const PAYMENT_STATUS_ID: Record<string, string> = {
  unpaid: "Belum Bayar",
  dp_paid: "DP Masuk",
  paid: "Lunas",
  refunded: "Refund",
};

/**
 * Neutralize potential Excel/CSV Formula Injection (OWASP).
 */
function safeCellText(value: string | null | undefined): string {
  const str = String(value ?? "").trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

export async function exportFinanceToExcel(params: {
  bookings: ExportBookingRow[];
  manualEntries?: ExportFinanceEntry[];
  periodLabel: string;
  fileSuffix: string;
}): Promise<void> {
  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Kavia Graduation Admin";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Laporan Keuangan", {
    views: [{ state: "frozen", ySplit: 5 }],
  });

  // Title block
  sheet.mergeCells("A1:Q1");
  const titleCell = sheet.getCell("A1");
  titleCell.value = "KAVIA GRADUATION - LAPORAN KEUANGAN RESERVASI";
  titleCell.font = { name: "Calibri", size: 15, bold: true, color: { argb: "FF181614" } };
  titleCell.alignment = { vertical: "middle", horizontal: "left" };
  sheet.getRow(1).height = 28;

  sheet.mergeCells("A2:Q2");
  const subCell = sheet.getCell("A2");
  subCell.value = `Periode: ${params.periodLabel}  |  Dicetak: ${new Date().toLocaleString("id-ID")}  |  Area: Yogyakarta, Solo, Semarang`;
  subCell.font = { name: "Calibri", size: 10, italic: true, color: { argb: "FF524C44" } };
  sheet.getRow(2).height = 20;

  sheet.getRow(3).height = 8;

  // Column definitions
  const headers = [
    "No",
    "Kode Booking",
    "Tgl Sesi",
    "Slot Waktu",
    "Nama Klien",
    "Kota",
    "Kampus / Venue",
    "Paket",
    "Status Sesi",
    "Harga Paket",
    "Add-on",
    "Diskon",
    "Total Tagihan",
    "Uang Masuk",
    "Sisa Tagihan",
    "Status Bayar",
    "Metode Bayar",
  ];

  const colWidths = [5, 16, 13, 21, 22, 13, 26, 20, 14, 15, 13, 13, 16, 16, 16, 14, 16];
  colWidths.forEach((w, idx) => {
    sheet.getColumn(idx + 1).width = w;
  });

  const headerRow = sheet.getRow(5);
  headerRow.height = 26;
  headers.forEach((label, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = label;
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFF7F3EC" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF181614" } };
    cell.alignment = {
      vertical: "middle",
      horizontal: idx >= 9 && idx <= 14 ? "right" : "center",
      wrapText: true,
    };
    cell.border = {
      top: { style: "thin", color: { argb: "FF3A342C" } },
      bottom: { style: "medium", color: { argb: "FFD4AE82" } },
      left: { style: "thin", color: { argb: "FF3A342C" } },
      right: { style: "thin", color: { argb: "FF3A342C" } },
    };
  });

  const currencyFormat = '"Rp" #,##0';
  const startDataRow = 6;

  // Exclude cancelled bookings from financial totals but still show them clearly
  const activeRowsForPackage: Record<string, ExportPackageSummary> = {};

  params.bookings.forEach((b, i) => {
    const rowIdx = startDataRow + i;
    const row = sheet.getRow(rowIdx);
    row.height = 22;
    const isCancelled = b.status === "cancelled";

    const values = [
      i + 1,
      safeCellText(b.reference_code),
      safeCellText(b.preferred_date),
      safeCellText(b.time_slot_label),
      safeCellText(b.full_name),
      safeCellText(b.city),
      safeCellText(b.campus),
      safeCellText(b.session_type),
      SESSION_STATUS_ID[b.status] || b.status,
      isCancelled ? 0 : b.package_price,
      isCancelled ? 0 : b.addon_amount,
      isCancelled ? 0 : b.discount_amount,
      isCancelled ? 0 : b.total_bill,
      isCancelled ? 0 : b.amount_paid,
      isCancelled ? 0 : b.remaining_balance,
      PAYMENT_STATUS_ID[b.payment_status] || b.payment_status,
      safeCellText(b.payment_method || "-"),
    ];

    values.forEach((val, cIdx) => {
      const cell = row.getCell(cIdx + 1);
      cell.value = val;
      cell.font = {
        name: "Calibri",
        size: 10,
        color: { argb: isCancelled ? "FF991B1B" : "FF181614" },
      };
      if (i % 2 === 1) {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFAF7F2" } };
      }
      if (cIdx >= 9 && cIdx <= 14) {
        cell.numFmt = currencyFormat;
        cell.alignment = { vertical: "middle", horizontal: "right" };
      } else if (cIdx === 0 || cIdx === 2 || cIdx === 8 || cIdx === 15) {
        cell.alignment = { vertical: "middle", horizontal: "center" };
      } else {
        cell.alignment = { vertical: "middle", horizontal: "left" };
      }
      cell.border = {
        top: { style: "hair", color: { argb: "FFDED6CA" } },
        bottom: { style: "hair", color: { argb: "FFDED6CA" } },
        left: { style: "hair", color: { argb: "FFDED6CA" } },
        right: { style: "hair", color: { argb: "FFDED6CA" } },
      };
    });

    if (!isCancelled) {
      const key = b.session_type || "Lainnya";
      if (!activeRowsForPackage[key]) {
        activeRowsForPackage[key] = {
          package_name: key,
          order_count: 0,
          gross_revenue: 0,
          collected: 0,
          outstanding: 0,
        };
      }
      activeRowsForPackage[key].order_count += 1;
      activeRowsForPackage[key].gross_revenue += b.total_bill;
      activeRowsForPackage[key].collected += b.amount_paid;
      activeRowsForPackage[key].outstanding += b.remaining_balance;
    }
  });

  // Totals row using real Excel SUM formulas
  const endDataRow = startDataRow + params.bookings.length - 1;
  const totalRowIdx = Math.max(startDataRow, endDataRow + 1);
  const totalRow = sheet.getRow(totalRowIdx);
  totalRow.height = 26;

  sheet.mergeCells(`A${totalRowIdx}:I${totalRowIdx}`);
  const totalLabel = totalRow.getCell(1);
  totalLabel.value = "TOTAL KESELURUHAN (NON-BATAL)";
  totalLabel.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF181614" } };
  totalLabel.alignment = { vertical: "middle", horizontal: "right" };

  const sumCols = ["J", "K", "L", "M", "N", "O"];
  sumCols.forEach((colLetter, idx) => {
    const cell = totalRow.getCell(10 + idx);
    cell.value =
      params.bookings.length > 0
        ? { formula: `SUM(${colLetter}${startDataRow}:${colLetter}${endDataRow})` }
        : 0;
    cell.numFmt = currencyFormat;
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF181614" } };
    cell.alignment = { vertical: "middle", horizontal: "right" };
  });

  for (let c = 1; c <= 17; c++) {
    const cell = totalRow.getCell(c);
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEFE9DF" } };
    cell.border = {
      top: { style: "thin", color: { argb: "FF7A5329" } },
      bottom: { style: "double", color: { argb: "FF181614" } },
      left: { style: "thin", color: { argb: "FFDED6CA" } },
      right: { style: "thin", color: { argb: "FFDED6CA" } },
    };
  }

  // Sheet 2: Manual Cashflow (Pemasukan & Pengeluaran Manual)
  const manualEntries = params.manualEntries ?? [];
  const cashSheet = workbook.addWorksheet("Kas Manual", {
    views: [{ state: "frozen", ySplit: 4 }],
  });
  cashSheet.mergeCells("A1:H1");
  const cTitle = cashSheet.getCell("A1");
  cTitle.value = `KAS MANUAL (PEMASUKAN & PENGELUARAN OPERASIONAL) - ${params.periodLabel}`;
  cTitle.font = { name: "Calibri", size: 13, bold: true, color: { argb: "FF1F2A44" } };
  cashSheet.getRow(1).height = 26;

  const cHeaders = [
    "No",
    "Tanggal",
    "Jenis",
    "Kategori",
    "Keterangan",
    "Metode",
    "Pemasukan",
    "Pengeluaran",
  ];
  [5, 13, 14, 22, 30, 15, 16, 16].forEach((w, idx) => {
    cashSheet.getColumn(idx + 1).width = w;
  });

  const cHeaderRow = cashSheet.getRow(4);
  cHeaderRow.height = 24;
  cHeaders.forEach((h, idx) => {
    const cell = cHeaderRow.getCell(idx + 1);
    cell.value = h;
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFAF7F2" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F2A44" } };
    cell.alignment = { vertical: "middle", horizontal: idx >= 6 ? "right" : "center" };
  });

  let manualIncomeSum = 0;
  let manualExpenseSum = 0;

  manualEntries.forEach((entry, idx) => {
    const r = cashSheet.getRow(5 + idx);
    r.height = 22;
    const incVal = entry.type === "income" ? entry.amount : 0;
    const expVal = entry.type === "expense" ? entry.amount : 0;
    manualIncomeSum += incVal;
    manualExpenseSum += expVal;

    r.getCell(1).value = idx + 1;
    r.getCell(2).value = safeCellText(entry.entry_date);
    r.getCell(3).value = entry.type === "income" ? "Pemasukan" : "Pengeluaran";
    r.getCell(4).value = safeCellText(entry.category);
    r.getCell(5).value = safeCellText(entry.title);
    r.getCell(6).value = safeCellText(entry.payment_method || "-");
    r.getCell(7).value = incVal;
    r.getCell(8).value = expVal;

    r.getCell(1).alignment = { vertical: "middle", horizontal: "center" };
    r.getCell(2).alignment = { vertical: "middle", horizontal: "center" };
    r.getCell(3).alignment = { vertical: "middle", horizontal: "center" };
    r.getCell(7).numFmt = currencyFormat;
    r.getCell(8).numFmt = currencyFormat;
    r.getCell(7).alignment = { vertical: "middle", horizontal: "right" };
    r.getCell(8).alignment = { vertical: "middle", horizontal: "right" };
  });

  const cTotalIdx = 5 + manualEntries.length;
  const cTotalRow = cashSheet.getRow(cTotalIdx);
  cTotalRow.height = 25;
  cashSheet.mergeCells(`A${cTotalIdx}:F${cTotalIdx}`);
  cTotalRow.getCell(1).value = "TOTAL KAS MANUAL";
  cTotalRow.getCell(1).font = { name: "Calibri", size: 10, bold: true };
  cTotalRow.getCell(1).alignment = { vertical: "middle", horizontal: "right" };
  cTotalRow.getCell(7).value =
    manualEntries.length > 0 ? { formula: `SUM(G5:G${cTotalIdx - 1})` } : 0;
  cTotalRow.getCell(8).value =
    manualEntries.length > 0 ? { formula: `SUM(H5:H${cTotalIdx - 1})` } : 0;
  [7, 8].forEach((col) => {
    cTotalRow.getCell(col).numFmt = currencyFormat;
    cTotalRow.getCell(col).font = { name: "Calibri", size: 10, bold: true };
    cTotalRow.getCell(col).alignment = { vertical: "middle", horizontal: "right" };
  });
  for (let c = 1; c <= 8; c++) {
    cTotalRow.getCell(c).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3ECE0" } };
  }

  // Sheet 3: Rekap Laba Bersih & Ringkasan Per Paket
  const bookingCollectedSum = params.bookings
    .filter((b) => b.status !== "cancelled")
    .reduce((acc, b) => acc + b.amount_paid, 0);

  const summarySheet = workbook.addWorksheet("Rekap & Per Paket");
  summarySheet.mergeCells("A1:E1");
  const sTitle = summarySheet.getCell("A1");
  sTitle.value = `REKAP LABA BERSIH & RINGKASAN PER PAKET (${params.periodLabel})`;
  sTitle.font = { name: "Calibri", size: 13, bold: true, color: { argb: "FF1F2A44" } };
  summarySheet.getRow(1).height = 26;

  [28, 16, 20, 20, 20].forEach((w, idx) => {
    summarySheet.getColumn(idx + 1).width = w;
  });

  // Net balance recap block
  const recapRows: [string, number][] = [
    ["Uang Masuk dari Booking (DP & Pelunasan)", bookingCollectedSum],
    ["Pemasukan Manual Lainnya", manualIncomeSum],
    ["Total Pemasukan Keseluruhan", bookingCollectedSum + manualIncomeSum],
    ["Total Pengeluaran Operasional", manualExpenseSum],
    ["SALDO / LABA BERSIH", bookingCollectedSum + manualIncomeSum - manualExpenseSum],
  ];

  recapRows.forEach(([label, val], idx) => {
    const r = summarySheet.getRow(3 + idx);
    r.height = 22;
    r.getCell(1).value = label;
    r.getCell(2).value = val;
    r.getCell(2).numFmt = currencyFormat;
    r.getCell(2).alignment = { vertical: "middle", horizontal: "right" };
    const isHighlight = idx === 2 || idx === 4;
    if (isHighlight) {
      r.getCell(1).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF1F2A44" } };
      r.getCell(2).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF1F2A44" } };
      r.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3ECE0" } };
      r.getCell(2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3ECE0" } };
    }
  });

  const sHeaders = ["Nama Paket", "Jumlah Order", "Total Nilai Order", "Uang Masuk", "Sisa Tagihan"];
  const sHeaderRow = summarySheet.getRow(10);
  sHeaderRow.height = 24;
  sHeaders.forEach((h, idx) => {
    const cell = sHeaderRow.getCell(idx + 1);
    cell.value = h;
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFAF7F2" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F2A44" } };
    cell.alignment = { vertical: "middle", horizontal: idx >= 1 ? "right" : "left" };
  });

  const pkgSummaries = Object.values(activeRowsForPackage);
  pkgSummaries.forEach((item, idx) => {
    const r = summarySheet.getRow(11 + idx);
    r.height = 22;
    r.getCell(1).value = safeCellText(item.package_name);
    r.getCell(2).value = item.order_count;
    r.getCell(3).value = item.gross_revenue;
    r.getCell(4).value = item.collected;
    r.getCell(5).value = item.outstanding;
    r.getCell(2).alignment = { vertical: "middle", horizontal: "right" };
    [3, 4, 5].forEach((col) => {
      r.getCell(col).numFmt = currencyFormat;
      r.getCell(col).alignment = { vertical: "middle", horizontal: "right" };
    });
  });

  const sTotalIdx = 11 + pkgSummaries.length;
  const sTotalRow = summarySheet.getRow(sTotalIdx);
  sTotalRow.height = 24;
  sTotalRow.getCell(1).value = "TOTAL";
  sTotalRow.getCell(1).font = { name: "Calibri", size: 10, bold: true };
  if (pkgSummaries.length > 0) {
    sTotalRow.getCell(2).value = { formula: `SUM(B11:B${sTotalIdx - 1})` };
    sTotalRow.getCell(3).value = { formula: `SUM(C11:C${sTotalIdx - 1})` };
    sTotalRow.getCell(4).value = { formula: `SUM(D11:D${sTotalIdx - 1})` };
    sTotalRow.getCell(5).value = { formula: `SUM(E11:E${sTotalIdx - 1})` };
  } else {
    sTotalRow.getCell(2).value = 0;
    sTotalRow.getCell(3).value = 0;
    sTotalRow.getCell(4).value = 0;
    sTotalRow.getCell(5).value = 0;
  }
  for (let c = 1; c <= 5; c++) {
    const cell = sTotalRow.getCell(c);
    cell.font = { name: "Calibri", size: 10, bold: true };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF3ECE0" } };
    if (c >= 3) cell.numFmt = currencyFormat;
    if (c >= 2) cell.alignment = { vertical: "middle", horizontal: "right" };
  }

  // Trigger browser download
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `Laporan-Keuangan-Kavia-Graduation-${params.fileSuffix}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
