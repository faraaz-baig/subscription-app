type PdfParsed = {
  text: string;
  pages: number;
};

type CsvParsed = {
  rows: Record<string, string>[];
};

export function normalizePdf(parsed: PdfParsed): string {
  return parsed.text
    .replace(/\r/g, "")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

export function normalizeCsv(parsed: CsvParsed): string {
  return parsed.rows
    .map((row) => {
      return Object.values(row).join(" | ");
    })
    .join("\n");
}