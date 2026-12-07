# Cognexa — Domain Model Candidates

> **Source of Truth:** [Cognexa_PRD_and_ICM_Codex_Prompt.md §8](../../Cognexa_PRD_and_ICM_Codex_Prompt.md)
> **Status:** Initial candidate grouping for `M0` review. Exact Prisma schema, constraints, indexes, and cardinalities will be finalized in `M2` after approval.

## Bounded Contexts & Entities

### 1. Identity & Access
- `User`
- `Role` (if RBAC is needed for student vs. content admin/curator)

### 2. GATE Syllabus & Knowledge Base
- `GATEBranch` (e.g., CSE)
- `SyllabusVersion` (year/version tracking)
- `Subject`
- `SyllabusUnit`
- `Topic`
- `TopicPrerequisite` (self-referencing prerequisite graph)
- `Concept`
- `LearningResource`
- `ContentSource` (provenance, license/attribution, review status)
- `ContentEmbedding` (retrieval-chunk representation for `pgvector`)

### 3. Questions & Assessments
- `Question` (curated PYQ vs. AI-generated flag)
- `QuestionOption`
- `QuestionSolution`
- `Quiz`
- `QuizQuestion`
- `QuizAttempt`
- `QuizAttemptAnswer`

### 4. Tutoring & Learning Progress
- `Conversation`
- `Message`
- `StudentTopicProgress`
- `LearningSession`
- `LearningRecommendation`
