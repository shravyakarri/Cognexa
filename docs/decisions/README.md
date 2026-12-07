# Architecture Decisions & Open Questions

## Resolved Decisions
| ID | Decision | Rationale |
| :--- | :--- | :--- |
| **ADR-001** | Use ICM **System Map** form (`AGENTS.md` + `docs/`) | Cognexa is a multi-service software system edited by future coding agents; System Map avoids forcing a linear pipeline. |
| **ADR-002** | PostgreSQL + `pgvector` without Supabase | Explicit PRD requirement (§3, §6, §14). |
| **ADR-003** | NestJS (`apps/api`) as trusted boundary | Centralizes auth, RBAC, Prisma migrations, and private student data access. |
| **ADR-004** | Monorepo tooling: `pnpm` workspaces | Fast, strict dependency resolution for `apps/web` and `apps/api`. |
| **ADR-005** | Auth strategy: JWT (access + refresh tokens) | Stateless API auth in NestJS, easy to consume from `apps/web`. |
| **ADR-006** | Content four-eyes & review-on-edit (`CONTENT_FOUR_EYES=true`, `CONTENT_REVIEW_ON_EDIT=true`) | Prevents authors from self-publishing without an admin override reason, and routes edited published resources back to `IN_REVIEW` by default. |

## Open Decisions (To Resolve Before/During M1–M2)
1. **Primary LLM Provider & Embedding Model (`apps/ai`):** Recommend an OpenAI-compatible adapter (e.g., `gpt-4o-mini` or Gemini) behind a config flag, paired with a standard embedding model (e.g., `text-embedding-3-small`, 1536 dims).
2. **`pgvector` & Prisma Migration Approach:** Recommend `Unsupported("vector(1536)")` in `schema.prisma` + a custom Prisma SQL migration (`CREATE EXTENSION IF NOT EXISTS vector;` + HNSW index) so Prisma stays the single migration source of truth.
3. **Rust Interface (`M6`):** Deferred until `M6` benchmarking. **PyO3** (in-process Python module) is recommended if `apps/ai` is the sole caller; **HTTP/gRPC** only if multiple services call it.
