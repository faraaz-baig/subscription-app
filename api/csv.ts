import Papa from "papaparse";

export async function parseCsv(file: File) {
  const text = await file.text();

  const result = Papa.parse(text, {
    header: true,
    skipEmptyLines: true
  });

  return {
    fields: result.meta.fields,
    rows: result.data
  };
}