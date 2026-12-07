# Milestone & Task Status

> **Source of Truth:** [Cognexa_PRD_and_ICM_Codex_Prompt.md §12](../../Cognexa_PRD_and_ICM_Codex_Prompt.md)

| Milestone | Scope | Status |
| :--- | :--- | :--- |
| **M0** | Product & ICM architecture planning | **Done** |
| **M1** | Repository foundation (monorepo, Docker Compose, health checks) | **Done** |
| **M2** | Database (Prisma schema/migrations) & authentication | **Done** |
| **M3** | GATE content foundation & curation workflow | **Done** |
| **M4** | AI service (`apps/ai`), RAG, citations & uncertainty | **Done** |
| **M5** | Learning features (history, quizzes, progress, recommendations) | **Done** |
| **Visual Explainers v1** | Interactive CPU Scheduling explainer (`FCFS`, `SJF`, `SRTF`, `RR`, `Priority`) | **Done** |
| **PYQ + Mock Tests v1** | PYQ practice + timed GATE-style mock tests (`MCQ`/`MSQ`/`NAT`, negative marking) | **Done** |
| **Hint-first Tutor v1** | Streaming SSE tutor (`explain`/`hint`/`solution`/`check`/`simpler`), KaTeX + code highlighting | **Done** |
| **Revision Queue + Mistake Notebook v1** | Simplified SM-2 spaced repetition, 14-day forecast, mistake tagging & notes | **Done** |
| **Study Planner v1** | Prerequisite-aware gentle study planner, 15% buffer, refresh diff & `.ics` export | **Done** |
| **Insights + Milestones v1** | Weekly self-comparison, data-derived insights, quiet milestones & preferences | **Done** |
| **PWA Offline + Theme Toggle v1** | Installable PWA (`vite-plugin-pwa`), IndexedDB outbox/cache, `ThemeProvider` & `ThemeToggle` | **Done** |
| **Admin Content Studio v1** | Role-guarded `/admin/*` studio, four-eyes publish, optimistic locking & audit | **Done** |
| **M6** | Rust integration (only if benchmarked workload justifies it) | **Next** |
| **M7** | Quality, security review, evals & deployment docs | Pending |

## Exact Next Step
Present the proposed monorepo structure, service boundaries, data model candidates, and open decisions to the user for **M0 human approval**. Upon approval, begin **M1 — Repository foundation**.
