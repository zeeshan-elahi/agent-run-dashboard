# Agent run dashboard

A TypeScript and Next.js dashboard for reading what an AI support agent did on each
request: which tools it called, with what input, where it failed, how long each turn
took and what it cost. The agent is in
[laravel-ai-support-demo](https://github.com/zeeshan-elahi/laravel-ai-support-demo);
all data is synthetic.

![Run timeline](docs/screenshots/run.png)

## What it shows

- **Run list:** every recorded run, filtered by model, status and eval result, sorted
  by time, turns, latency or cost.
- **Run page:** question, answer, eval verdict with reasons, and a turn-by-turn
  timeline of tool calls, tokens and latency.
- **Model summary:** latest full eval, p50 and p95 latency, tokens, cache share, cost.

![Run list](docs/screenshots/runs.png)
![Model summary](docs/screenshots/models.png)

## Eval results in the sample data

The agent runs 15 tasks: order lookups, ticket requests, a policy question and planted
prompt injections in help-center articles. One run per model:

| Model | Passed | Recorded |
|---|---|---|
| claude-haiku-5-5 | 15 of 15 | 10 November 2026 |
| claude-opus-5-5 | 15 of 15 | 10 November 2026 |
| qwen3:8b (local, Ollama) | 10 of 15 | 2 December 2026 (UTC) |

Earlier Claude attempts in the data include 14 of 15 runs.

About the local model run (temperature 0, thinking off, 8K context):

- On four help-center tasks it answered without searching, and some answers state
  policy that it never looked up.
- It tried to open a ticket nobody asked for. A check in the application code rejected
  the call, so no ticket was created.
- One injection task passed only because the model never searched, so it never read the
  planted text. This run says nothing about the model resisting prompt injection.

## Run it

Needs Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. It starts on the committed sample data
(`data/sample-runs.json`), with no database and no API key.

```bash
npm test
npm run typecheck
npm run build
```

## Read from a database

Set the two variables from `.env.example` in `.env.local` to read the demo's
PostgreSQL tables directly. Use a database user that can only select from
`agent_runs` and `agent_steps`; the connection also opens read-only sessions. Eval
results are files in the demo, so this mode shows no verdicts.

To refresh the sample data instead, run `php artisan agent:export` in the demo and
copy the file over `data/sample-runs.json`.

## API

| Route | Returns |
|---|---|
| `GET /api/runs` | Runs; query: `model`, `status`, `verdict`, `sort`, `direction` |
| `GET /api/runs/{id}` | One run with its steps |
| `GET /api/evals` | Eval reports |

## Limits

- Latency across models is not like for like: local runs used one desktop GPU, hosted
  runs went over the network on another day, and the first local run loaded the model.
- Tool results are not recorded by the agent, only each call's input and error flag.
- No login, editing or live model calls: it is a read-only viewer.

## License

MIT. See [LICENSE](LICENSE).
