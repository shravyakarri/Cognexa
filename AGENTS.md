# Cognexa — Agent Workspace Entry (ICM System Map)

> **Product Scope Source of Truth:** [Cognexa_PRD_and_ICM_Codex_Prompt.md](Cognexa_PRD_and_ICM_Codex_Prompt.md) (v1.1). Do not duplicate PRD requirements here; link to it.

## Current State
- **Active Milestone:** `M5` complete; ready for `M6` (Optional Rust integration, only if benchmarked workload justifies it) or `M7` (Quality & deployment).
- **Next Approved Task:** Evaluate whether any `apps/ai` workload warrants Rust (`crates/cognexa-core`) or proceed to `M7`.
- **Status & Task Tracker:** [docs/milestones/STATUS.md](docs/milestones/STATUS.md)

## Repository Navigation
| Area | Purpose | Path |
| :--- | :--- | :--- |
| **Product Scope** | Vision, features, NFRs, milestones | [Cognexa_PRD_and_ICM_Codex_Prompt.md](Cognexa_PRD_and_ICM_Codex_Prompt.md) |
| **System Architecture** | Monorepo layout, service boundaries, flows | [docs/architecture/README.md](docs/architecture/README.md) |
| **Data Model** | Initial domain entities & bounded contexts | [docs/architecture/data-model.md](docs/architecture/data-model.md) |
| **Decisions (ADRs)** | Resolved & open architecture decisions | [docs/decisions/README.md](docs/decisions/README.md) |
| **Design System** | Arctic Aurora tokens, theme, typography | [docs/DesignSystem.md](docs/DesignSystem.md) |
| **Product Principles** | UX, AI companion, accessibility rules | [docs/ProductPrinciple.md](docs/ProductPrinciple.md) |
| **Milestones** | M0–M7 progress & next step | [docs/milestones/STATUS.md](docs/milestones/STATUS.md) |

## Working Rules
1. **No Supabase:** PostgreSQL + `pgvector` only.
2. **NestJS is the trusted boundary:** All client requests, auth, and private student data access go through NestJS.
3. **Python owns AI orchestration:** FastAPI handles LLM adapters, RAG retrieval, and intent routing.
4. **Rust is optional & evidence-based:** Only integrate in `M6` for benchmarked, performance-intensive tasks.
5. **One home per fact:** Keep this file concise; put details in `docs/`.
