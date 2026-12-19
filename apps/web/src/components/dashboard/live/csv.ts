const FORMULA_START = /^[=+\-@\t\r]/u;

/** Quotes a value for CSV, and stops spreadsheet apps running formulas. */
function cell(value: string | number) {
  let text = String(value);
  if (FORMULA_START.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replaceAll('"', '""')}"`;
}

/** Builds a CSV file in the browser and downloads it. */
export function downloadCsv(
  fileName: string,
  header: string[],
  rows: Array<Array<string | number>>
) {
  const lines = [header, ...rows].map((row) => row.map(cell).join(","));
  const blob = new Blob([`${lines.join("\n")}\n`], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
