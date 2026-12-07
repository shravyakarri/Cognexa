# `cognexa-core` — Rust Performance Component (M6 Proposal)

> **Status:** Proposal only (M1). Do not implement until `M6` profiling/benchmarking justifies a workload.

## Candidate Workloads
- High-throughput text/document chunking and normalization for GATE syllabus ingestion.
- Computational BM25 / hybrid re-ranking of retrieved `pgvector` candidates.

## Proposed Interface
- **Primary recommendation:** **PyO3** native Python extension imported directly by `apps/ai` (zero network serialization overhead).
- **Fallback:** Local HTTP/gRPC sidecar if multiple services ever need direct access.
