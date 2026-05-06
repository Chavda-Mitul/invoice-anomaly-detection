# SentinelInvoice

An autonomous AI invoice auditing engine that parses PDF invoices, validates structured data, detects fraud via web enrichment and vendor memory, and routes suspicious invoices to human reviewers — all with zero manual intervention for trusted vendors.

---

## Architecture

```mermaid
graph TD
    A([📄 PDF Upload]) --> B[Parse\nLlamaParse OCR]
    B --> C[Classify\nIs it an invoice?]
    C -->|Rejected| Z1([❌ NOT_AN_INVOICE])
    C -->|Passed| D[Extract\nStructured Fields]
    D --> E[Validate Math\nLine items vs. total]
    E -->|Invalid| Z2([❌ INVALID_MATH])
    E -->|Valid| F[Check DB\nPrice History ±5%]
    F --> G{Anomaly\nRouter}
    G -->|New product /\nPrice mismatch| H[Enrichment\nTavily Web Search\n+ ReAct Agent]
    G -->|History matched| I[Auto Approve]
    H -->|Trust score ≥ 70\nNo red flags| I
    H -->|Suspicious| J[Human Checkpoint\nLangGraph Interrupt]
    I --> K[Finalize\nPostgreSQL Upsert]
    J --> K
    K --> Z3([✅ COMPLETED])
```

---

## Features

- **Multi-model pipeline** — LlamaParse for OCR, Google Gemini for structured extraction, Groq (Llama 3.3 70B) for agentic tool-calling
- **Product normalization** — strips SEO-optimized titles into clean `Brand + Model` identifiers; classifies each line item as `PRODUCT`, `SERVICE`, or `SYSTEM_FEE`
- **Vendor memory** — PostgreSQL stores verified prices; new invoices auto-validate against a ±5% historical deviation threshold
- **Web enrichment** — LangGraph ReAct agent uses Tavily to verify vendor legitimacy and find market-rate pricing for flagged items
- **Trust scoring** — structured risk profile (0–100 score, red flags, per-item price verification) determines auto-approve vs. human review routing
- **Human-in-the-loop** — LangGraph interrupt checkpoint holds suspicious invoices for reviewer decision before finalizing
- **Idempotent DB writes** — PostgreSQL `ON CONFLICT` upsert with a unique `(product_name, vendor)` index keeps price history current without duplicates
- **Zod schema validation** — all LLM structured outputs are validated before use; schema failures route gracefully through the state machine

---

## Tech Stack

| Layer | Technology |
|---|---|
| AI Orchestration | LangGraph, LangChain 1.x |
| LLM — Extraction | Google Gemini (`gemini-2.5-pro`) |
| LLM — Tool Use | Groq (`llama-3.3-70b-versatile`) |
| PDF Parsing | LlamaParse (`@llamaindex/llama-cloud`) |
| Web Search | Tavily Search API |
| Database | PostgreSQL (`pg`) |
| Backend | Express.js, Multer |
| Frontend | React 19, Vite, Tailwind CSS |
| Language | TypeScript (strict) |
| Monorepo | npm workspaces |

---

## Project Structure

```
├── packages/
│   ├── agent/          # @sentinel/agent — all AI logic (LangGraph pipeline)
│   │   └── src/
│   │       ├── graph.ts          # StateGraph definition + compiled graph
│   │       ├── lib/
│   │       │   ├── model.ts      # LLM client singleton
│   │       │   ├── schema.ts     # Zod schemas + TypeScript types
│   │       │   ├── state.ts      # LangGraph state annotation
│   │       │   └── db.ts         # PostgreSQL pool + table init
│   │       └── nodes/
│   │           ├── parse.ts              # LlamaParse PDF OCR
│   │           ├── classify.ts           # Invoice vs. non-invoice check
│   │           ├── extract.ts            # Structured field extraction
│   │           ├── invoice-validate-math.ts  # Line item math check
│   │           ├── ckeckInDB.ts          # Historical price lookup
│   │           ├── anomalyNode.ts        # Routing decision
│   │           ├── enrichment.ts         # Tavily ReAct agent
│   │           ├── humanCheckpoint.ts    # LangGraph interrupt
│   │           ├── autoApprove.ts        # Auto-approval
│   │           └── finalize.ts           # PostgreSQL upsert
│   ├── backend/        # @sentinel/backend — Express HTTP server
│   └── frontend/       # @sentinel/frontend — React UI
├── .env.example
└── package.json
```

---

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL running locally (or a connection URL)
- API keys for Groq, Gemini, LlamaCloud, and Tavily

### 1. Clone and install

```bash
git clone https://github.com/Chavda-Mitul/invoice-anomaly-detection.git
cd invoice-anomaly-detection
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
GROQ_API_KEY=your_groq_api_key
GEMINI_API_KEY=your_gemini_api_key
LLAMA_CLOUD_API_KEY=your_llamacloud_api_key
TAVILY_API_KEY=your_tavily_api_key
POSTGRES_DATABASE_URL=postgresql://postgres:password@localhost:5432/postgres
```

### 3. Build the agent package

```bash
npm run build -w @sentinel/agent
```

### 4. Run

```bash
# Run backend + frontend together
npm run dev

# Or individually
npm run dev:backend   # Express on http://localhost:3000
npm run dev:frontend  # Vite on http://localhost:5173
```

The database table is created automatically on first run.

---

## Docker

The fastest way to run the full stack (backend + frontend + PostgreSQL):

```bash
# Copy and fill in your API keys
cp .env.example .env

# Build and start all services
docker compose up --build
```

| Service | URL |
|---|---|
| Frontend (nginx) | http://localhost |
| Backend API | http://localhost:3000 |
| PostgreSQL | localhost:5432 |

The nginx container proxies `/api` requests to the backend, so no CORS issues and no hardcoded URLs.

---

## How It Works

1. **Upload** a PDF invoice via the frontend drag-and-drop UI
2. **Parse** — LlamaParse extracts full markdown text from the PDF
3. **Classify** — Groq/Llama checks whether the document is actually an invoice
4. **Extract** — Gemini extracts structured fields (vendor, line items, totals) with Zod validation. Each line item gets a `cleanedName` (e.g. `"Portronics Toad Ergo 4"` instead of the 50-word title) and a category (`PRODUCT` / `SERVICE` / `SYSTEM_FEE`)
5. **Validate Math** — line item amounts are summed and compared to the invoice total (tolerance: ±₹0.10)
6. **Check DB** — each PRODUCT item is looked up in the historical price database. Items within ±5% pass; new or mismatched items are flagged
7. **Enrich** (if flagged) — a Tavily-powered ReAct agent searches the web to verify the vendor and find market prices for flagged items. A synthesis model produces a trust score
8. **Route** — trust score ≥ 70 with no red flags → auto-approve. Otherwise → human review queue
9. **Finalize** — verified product prices are upserted into PostgreSQL for future invoice comparisons

---

## Environment Variables

| Variable | Description |
|---|---|
| `GROQ_API_KEY` | Groq API key (classification + enrichment agent) |
| `GEMINI_API_KEY` | Google Gemini API key (structured extraction) |
| `LLAMA_CLOUD_API_KEY` | LlamaCloud API key (PDF parsing) |
| `TAVILY_API_KEY` | Tavily API key (web search in enrichment) |
| `POSTGRES_DATABASE_URL` | PostgreSQL connection string |
