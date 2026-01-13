import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

function extractJson(raw: string) {
  const cleaned = raw
    .replace(/```json/g, "")
    .replace(/```/g, "")
    .trim();

  return JSON.parse(cleaned);
}

export async function extractSubscriptions(normalizedText: string) {
  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0,
    messages: [
      {
        role: "system",
        content:
          "You extract subscription information from financial data. Only include recurring SUBSCRIPTIONS (SaaS/streaming/memberships). Exclude one-off purchases, utilities (electricity/water/gas), groceries, restaurants, transport, rent payments, ATM withdrawals, taxes, and any CREDITS. Prefer entries containing words like 'subscription', 'membership', 'premium', 'cloud', 'workspace', or known services (Netflix, Spotify, YouTube, Disney+, Dropbox, Adobe, iCloud, LinkedIn, Microsoft 365, Google Workspace)."
      },
      {
        role: "user",
        content: `
Extract recurring subscriptions from the text below.

Rules:
- Only include debits; ignore credits.
- Prefer items explicitly marked as “Subscription”, “Membership”, “Premium”.
- Exclude Rent, groceries, dining, gas, utilities (except internet service), taxes, ATM withdrawals, marketplace shopping and one-off purchases.
- Return each subscription once with best-known billing_cycle and amount.

Return ONLY valid JSON.
Do NOT wrap the response in markdown.
Do NOT use backticks.
If a field is missing, use null.

Schema:
[
  {
    "service_name": string,
    "amount": number | null,
    "currency": string | null,
    "billing_cycle": "monthly" | "yearly" | "weekly" | "unknown",
    "last_seen": string | null
  }
]

TEXT:
"""
${normalizedText}
"""
        `
      }
    ]
  });

  const content = response.choices[0].message.content;

  if (!content) {
    throw new Error("No AI response");
  }

  return extractJson(content);
}

export async function streamSubscriptionsNDJSON(normalizedText: string, onLine: (line: string) => void) {
  const stream = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0,
    stream: true,
    messages: [
      {
        role: "system",
        content:
          "You extract subscription information from financial data. Only include recurring SUBSCRIPTIONS (SaaS/streaming/memberships). Exclude one-off purchases, utilities (electricity/water/gas), groceries, restaurants, transport, rent payments, ATM withdrawals, taxes, and any CREDITS. Prefer entries containing words like 'subscription', 'membership', 'premium', 'cloud', 'workspace', or known services (Netflix, Spotify, YouTube, Disney+, Dropbox, Adobe, iCloud, LinkedIn, Microsoft 365, Google Workspace). Output NDJSON: one JSON object per line, no arrays, no markdown."
      },
      {
        role: "user",
        content: `
Extract recurring subscriptions from the text below.

Rules:
- Only include debits; ignore credits.
- Prefer items explicitly marked as “Subscription”, “Membership”, “Premium”.
- Exclude Rent, groceries, dining, gas, utilities (except internet service), taxes, ATM withdrawals, marketplace shopping and one-off purchases.
- Return each subscription once with best-known billing_cycle and amount.

Output NDJSON where each line is one object:
{
  "service_name": string,
  "amount": number | null,
  "currency": string | null,
  "billing_cycle": "monthly" | "yearly" | "weekly" | "unknown",
  "last_seen": string | null
}

Do not wrap with brackets.
No backticks.
Each object on its own line.

TEXT:
"""
${normalizedText}
"""
        `
      }
    ]
  });

  let buffer = "";
  for await (const part of stream) {
    const chunk = part.choices?.[0]?.delta?.content ?? "";
    if (!chunk) continue;
    buffer += chunk;
    let idx;
    while ((idx = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, idx).trim();
      buffer = buffer.slice(idx + 1);
      if (line) onLine(line);
    }
  }
  const tail = buffer.trim();
  if (tail) onLine(tail);
}
