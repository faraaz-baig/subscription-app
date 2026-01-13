import * as pdfParse from "pdf-parse";

export async function parsePdf(file: File) {
  const buffer = await file.arrayBuffer();
  const data = await pdfParse(Buffer.from(buffer));

  return {
    pages: data.numpages,
    text: data.text.trim()
  };
}