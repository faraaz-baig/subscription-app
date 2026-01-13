# subscription-app — run this locally without missing a single step

ok listen. this is bun + svelte + hono. it streams results. you just want it running fast, no bullshit, no surprises. follow this exactly and you’ll be fine.

## what this is
- ui: sveltekit (vite) + tailwind
- api: hono (runs with bun)
- ai: openai (needs `OPENAI_API_KEY`)
- streaming: NDJSON from api to ui, so the loader number and service pills move in real-time

## before you start (do these first)
1. install bun:
   - mac: `curl -fsSL https://bun.sh/install | bash`
   - check: `bun -v` (should print a version)
2. install node (lts) if you don’t have it:
   - mac: `brew install node` or use nodejs.org installer
   - check: `node -v` (v18+ is fine)
3. get your OpenAI API key:
   - go to your openai account, copy the key (starts with `sk-`)
4. export your key in the same terminal you’ll use:
   - mac/zsh: `export OPENAI_API_KEY="sk-xxxx"`
   - keep this terminal open so the env stays set

## clone + install deps
1. clone the repo:
   - `git clone <your_repo_url>`
   - `cd subscription-app`
2. install deps with bun:
   - `bun install`

## run the servers (two terminals, don’t skip this)
1. terminal A — start the api (hono with bun):
   - `bun run dev:api`
   - you should see: `Started development server: http://localhost:3001`
   - leave this running
2. terminal B — start the ui (sveltekit/vite):
   - `bun run dev`
   - you’ll see a Local link like `http://localhost:5173` (if busy it’ll pick the next port, e.g. 5175)
   - open that link in the browser

the ui already proxies `/api` to `http://localhost:3001` for you. so as long as the api is running, the ui can talk to it.

## how to use it (actual flow)
1. open the ui link shown in terminal B.
2. drop a CSV or PDF of your recent statements (2–3 months is enough).
3. you’ll be moved to a loading page:
   - the big dollar number climbs in real-time as subscriptions stream in
   - service pills show up live (Netflix, Spotify, etc.)
4. when streaming finishes, it auto-jumps to the results page with totals.

## quick test (prove the stream works)
with the api running, try this in the repo root:
```
curl -s -N -F "file=@statement.csv;type=text/csv" http://localhost:3001/api/upload-stream | head -n 20
```
you should see NDJSON lines like:
```
{"type":"subscription","data":{"service_name":"Netflix Subscription","amount":15.99,"billing_cycle":"monthly", ...}}
{"type":"done"}
```

## scripts you’ll use
- `bun run dev` → ui server (sveltekit/vite)
- `bun run dev:api` → api server (hono with bun)
- `npm run check` → typecheck + svelte-check (optional but good)

## what files matter (so you know where things live)
- api:
  - `api/index.ts` → upload endpoints + NDJSON stream
  - `api/ai.ts` → calls openai, does streaming
  - `api/normalize.ts` → tidies up parsed text/csv for the ai prompt
- ui:
  - `src/routes/+page.svelte` → upload box, starts streaming and saves to sessionStorage
  - `src/routes/loading/+page.svelte` → shows the animated total + live service pills
  - `src/routes/results/+page.svelte` → final table + yearly total
- config:
  - `vite.config.ts` → proxies `/api` to `http://localhost:3001`

## common problems (and the fixes)
- port in use:
  - api says `EADDRINUSE` on 3001 → kill whatever’s using it:
    - `lsof -i:3001` then `kill -9 <pid>`
  - ui says 5173 in use → it auto-picks the next one (5174/5175), just use the link it prints
- openai key not set:
  - if you get an error or the stream never starts → run `export OPENAI_API_KEY="sk-xxxx"` in the same terminal and restart `bun run dev:api`
- ui can’t hit api:
  - make sure the api shows `http://localhost:3001` up and running
  - check `vite.config.ts` has `proxy: { "/api": "http://localhost:3001" }`
- the total looks wrong:
  - we only count real subscriptions (Netflix/Spotify/etc.). rent, utilities (except internet), groceries, restaurants, gas, one-off shopping, ATM, taxes, credits → ignored on purpose
  - amounts are sanitized (debits like `-9.99` become `9.99`), cycles normalized (`monthly/weekly/yearly`)

## done. that’s it.
two terminals, one env var, drop your file, watch it stream, get your results. if anything gets weird, read the “common problems” section again and just fix the thing it says.

