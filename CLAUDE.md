# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**SentinelInvoice** — an autonomous AI invoice anomaly detection engine. Goal: a digital auditor that parses PDFs, validates structured data, detects fraud via RAG-based vendor memory and web enrichment, and routes flagged invoices to humans. Prioritize fraud-prevention correctness over speed, and auditability over simplicity.

## Commands

All commands run from the repo root unless noted.

```bash
# Full dev (runs backend + frontend concurrently)
npm run dev

# Individual services
npm run dev:backend    # Express on http://localhost:3000
npm run dev:frontend   # Vite on http://localhost:5173

# Build agent package (required before backend can import @sentinel/agent)
npm run build -w @sentinel/agent

# Lint (frontend only)
npm run lint -w @sentinel/frontend
```

## Architecture

npm workspaces monorepo — four packages, each a strict layer:

| Package | Name | Layer |
|---|---|---|
| `packages/agent` | `@sentinel/agent` | AI brain — LangGraph StateGraph, Groq client, all AI logic |
| `packages/backend` | `@sentinel/backend` | HTTP transport — Express + Multer, routes only |
| `packages/frontend` | `@sentinel/frontend` | UI — React 19, Vite, Tailwind CSS |

**Layer rule:** the backend triggers the agent, never the reverse. The agent has zero knowledge of Express or HTTP.

**TypeScript:** `tsconfig.base.json` defines shared compiler options (`composite: true`, `es2022` target). Both `agent` and `backend` override with `"module": "commonjs"` and `"moduleResolution": "node16"`. Frontend uses `"moduleResolution": "bundler"` (Vite).

## Invoice State Machine

The `Invoice` type lives in `packages/backend/src/types.ts` and defines the processing lifecycle:

```
UPLOADED → PARSING → VALIDATING → ANOMALY_CHECK → HUMAN_REVIEW → COMPLETED
                                                                 → FAILED
```

Each LangGraph node in `packages/agent/src/graph.ts` is responsible for advancing the status. This is the audit trail backbone.

## Agent Package Structure

```
packages/agent/src/
  lib/model.ts    — ChatGroq singleton (llama-3.3-70b-versatile, temp 0.4)
  graph.ts        — LangGraph StateGraph + InvoiceStateAnnotation
```

The `InvoiceStateAnnotation` tracks `filePath`, `rawText`, and `status`. New nodes (extract, validate, anomaly_detector, human_checkpoint) are added here in later phases without touching the backend.

## Planned Pipeline Nodes (Phase 2+)

1. **parse** — PDF text extraction (skeleton in place)
2. **extract** — Groq tool-calling → Zod-validated structured fields
3. **enrich** — Tavily web search for unknown vendor validation
4. **anomaly_detector** — Pinecone RAG over historical vendor pricing + LLM heuristics
5. **human_checkpoint** — LangGraph interrupt point for flagged invoices
6. **finalize** — PostgreSQL audit log persistence

## Key Implementation Details

- Uploaded PDFs land in `packages/backend/uploads/` (auto-created at startup)
- Multer config is isolated in `packages/backend/src/config/multer.ts` — not in the route
- Frontend hardcodes backend URL as `http://localhost:3000` in `App.tsx`
- `GROQ_API_KEY` must be set in `.env` — see `.env.example` at the repo root
- Agent validates `GROQ_API_KEY` at import time (fail-fast before any request is served)
