# Cognexa — System Architecture

> **Source of Truth:** [Cognexa_PRD_and_ICM_Codex_Prompt.md](../../Cognexa_PRD_and_ICM_Codex_Prompt.md)

## 1. Proposed Monorepo Structure

```text
Cognexa/
├── AGENTS.md                          # Root ICM entry & routing map
├── Cognexa_PRD_and_ICM_Codex_Prompt.md # Product-scope source of truth (v1.1)
├── PRD.md                             # Legacy v1.0 PRD (kept for reference)
├── docker-compose.yml                 # Local Postgres+pgvector, API, AI, Web (M1)
├── .env.example                       # Shared environment template (M1)
├── docs/
│   ├── architecture/
│   │   ├── README.md                  # This file: system map & boundaries
│   │   └── data-model.md              # Domain model candidates & bounded contexts
│   ├── decisions/
│   │   └── README.md                  # ADRs & open decisions
│   └── milestones/
│       └── STATUS.md                  # M0–M7 tracker
├── apps/
│   ├── web/                           # React + TypeScript + Vite frontend (M1)
│   ├── api/                           # NestJS + TypeScript + Prisma primary API (M1)
│   └── ai/                            # Python + FastAPI AI/RAG orchestration (M1)
└── crates/
    └── cognexa-core/                  # Optional Rust performance component (M1 scaffold / M6 eval)
```

## 2. Service Boundaries & Responsibilities

| Service | Stack | Owns | Does NOT Own |
| :--- | :--- | :--- | :--- |
| **Web (`apps/web`)** | React, TypeScript, Vite | UI, routing, accessible components, client state | Business logic, direct DB/AI calls |
| **API (`apps/api`)** | NestJS, TypeScript, Prisma | Auth/JWT, RBAC, business rules, Prisma migrations, primary PostgreSQL access, proxying AI requests | LLM prompting, vector ranking, heavy ML |
| **AI (`apps/ai`)** | Python, FastAPI | LLM provider adapter, intent routing, RAG retrieval (`pgvector`), citation & uncertainty formatting | User auth, direct client exposure, writing private student records |
| **Rust (`crates/cognexa-core`)** | Rust (HTTP/gRPC or PyO3) | *Optional (M6):* Benchmarked text preprocessing or ranking/filtering | LLM orchestration, duplicating Python pipelines |
| **Database** | PostgreSQL + `pgvector` | Relational data, embeddings, migrations (via Prisma) | Supabase-specific services |

## 3. Request & Data Flows

### 3.1 Standard Application Flow
`Web (React)` → `API (NestJS)` → `Prisma` → `PostgreSQL`

### 3.2 AI Tutoring / RAG Flow
1. `Web` sends student query to `API (NestJS)`.
2. `API` validates JWT, enforces student scope, and forwards sanitized context + query to `AI (FastAPI)`.
3. `AI` classifies intent/topic, queries `pgvector` / approved content, ranks chunks, and calls the LLM adapter.
4. `AI` returns grounded response + source citations + uncertainty flag to `API`.
5. `API` persists `Conversation` / `Message` / progress records and returns the response to `Web`.

## 4. Local Development, Testing & Security
- **Local Dev:** Docker Compose orchestrating `postgres` (`pgvector/pgvector`), `api`, `ai`, and `web` with health checks and `.env.example`.
- **Testing Strategy:** Unit tests per service, Prisma migration/integration tests, API↔AI contract tests, and an AI RAG evaluation suite (citation & uncertainty checks).
- **Security & Privacy:** Never commit secrets; hash passwords; validate all service-boundary inputs; enforce per-student authorization; minimize PII sent to LLM providers; ensure AI service timeouts/failures degrade gracefully without crashing `apps/api`.
