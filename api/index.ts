import { Hono } from "hono";
import { parsePdf } from "./pdf";
import { parseCsv } from "./csv";
import { normalizePdf, normalizeCsv } from "./normalize";
import { extractSubscriptions, streamSubscriptionsNDJSON } from "./ai";



const app = new Hono();

app.post("/api/upload", async (c) => {
  const body = await c.req.parseBody();
  const file = body["file"];

  if (!(file instanceof File)) {
    return c.json({ error: "No file uploaded" }, 400);
  }

 let parsed;
let normalizedText = "";

if (file.type === "application/pdf") {
  parsed = await parsePdf(file);
  parsed.text = parsed.text.slice(0, 8000);
  normalizedText = normalizePdf(parsed);
} else if (
  file.type === "text/csv" ||
  file.type === "application/vnd.ms-excel"
) {
  parsed = await parseCsv(file);
  parsed.rows = parsed.rows.slice(0, 200);
  normalizedText = normalizeCsv(parsed);
} else {
  return c.json({ error: "Unsupported file type" }, 400);
}

// ✅ CALL CHATGPT
const subscriptions = await extractSubscriptions(normalizedText);



return c.json({
  success: true,
  filename: file.name,
  subscriptions
});
});

app.post("/api/upload-stream", async (c) => {
  const body = await c.req.parseBody();
  const file = body["file"];

  if (!(file instanceof File)) {
    return c.json({ error: "No file uploaded" }, 400);
  }

  let parsed: any;
  let normalizedText = "";

  let closed = false;

  if (file.type === "application/pdf") {
    parsed = await parsePdf(file);
    parsed.text = parsed.text.slice(0, 8000);
    normalizedText = normalizePdf(parsed);
  } else if (file.type === "text/csv" || file.type === "application/vnd.ms-excel") {
    parsed = await parseCsv(file);
    parsed.rows = parsed.rows.slice(0, 200);
    normalizedText = normalizeCsv(parsed);
  } else {
    return c.json({ error: "Unsupported file type" }, 400);
  }

  const stream = new ReadableStream({
    start(controller) {
      const seen = new Set<string>();
      const safeClose = () => {
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {
          }
        }
      };
      const enqueue = (obj: unknown) => {
        if (closed) return;
        controller.enqueue(new TextEncoder().encode(JSON.stringify(obj) + "\n"));
      };
      enqueue({ type: "start", filename: file.name });
      (async () => {
        try {
          await streamSubscriptionsNDJSON(normalizedText, (line) => {
            try {
              const item = JSON.parse(line);
              const amountRaw = (item?.amount ?? null);
              let amount: number | null = null;
              if (typeof amountRaw === "number") amount = Math.abs(amountRaw);
              else if (typeof amountRaw === "string") {
                const parsed = parseFloat(amountRaw.replace(/[^0-9.\-]/g, ""));
                amount = Number.isFinite(parsed) ? Math.abs(parsed) : null;
              }
              const cycleRaw = (item?.billing_cycle ?? "unknown");
              const billing_cycle = typeof cycleRaw === "string" ? cycleRaw.toLowerCase() : "unknown";
              const clean = {
                service_name: item?.service_name ?? "Unknown",
                amount,
                currency: item?.currency ?? null,
                billing_cycle,
                last_seen: item?.last_seen ?? null
              };
              const key = `${String(clean.service_name).toLowerCase().trim()}::${clean.billing_cycle}`;
              if (!seen.has(key)) {
                seen.add(key);
                enqueue({ type: "subscription", data: clean });
              }
            } catch {
              enqueue({ type: "raw", data: line });
            }
          });
          enqueue({ type: "done" });
        } catch (err: any) {
          enqueue({ type: "error", message: err?.message ?? "stream failed" });
        } finally {
          safeClose();
        }
      })();
    },
    cancel() {
      closed = true;
    }
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson",
      "Cache-Control": "no-cache"
    }
  });
});

export default {
  port: 3001,
  fetch: app.fetch
};
