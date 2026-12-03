import * as XLSX from "xlsx";

export type ExcelCellValue = string | number | boolean | null | undefined;

export interface ExcelSheetInput {
  name: string;
  rows: ExcelCellValue[][];
}

function sanitizeSheetName(name: string, index: number): string {
  const cleaned = (name || `Sheet${index + 1}`)
    .replace(/[\\/?*[\]:]/g, " ")
    .trim()
    .slice(0, 31);
  return cleaned || `Sheet${index + 1}`;
}

function computeColumnWidths(rows: ExcelCellValue[][]) {
  const colWidths: number[] = [];
  for (const row of rows) {
    if (!Array.isArray(row)) continue;
    row.forEach((cell, colIdx) => {
      const len = String(cell ?? "").length;
      colWidths[colIdx] = Math.max(colWidths[colIdx] ?? 10, Math.min(len + 3, 48));
    });
  }
  return colWidths.map((wch) => ({ wch }));
}

/**
 * Generates and triggers a browser download of a real .xlsx Excel workbook
 * with auto-fitted column widths across one or more worksheets.
 */
export function downloadExcelWorkbook(filename: string, sheets: ExcelSheetInput[]) {
  const workbook = XLSX.utils.book_new();
  const usedNames = new Set<string>();

  sheets.forEach((sheet, idx) => {
    let sheetName = sanitizeSheetName(sheet.name, idx);
    if (usedNames.has(sheetName)) {
      sheetName = sanitizeSheetName(`${sheetName.slice(0, 27)}_${idx + 1}`, idx);
    }
    usedNames.add(sheetName);

    const worksheet = XLSX.utils.aoa_to_sheet(sheet.rows);
    worksheet["!cols"] = computeColumnWidths(sheet.rows);
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  });

  const safeFilename = filename.endsWith(".xlsx")
    ? filename
    : `${filename.replace(/\.csv$/i, "")}.xlsx`;

  XLSX.writeFile(workbook, safeFilename);
  return safeFilename;
}
