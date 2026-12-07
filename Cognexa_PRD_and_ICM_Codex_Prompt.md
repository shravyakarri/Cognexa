 Cognexa --- Product Requirements Document (PRD)

**Version:** 1.1\
**Status:** Draft for architecture planning\
**Product:** Cognexa --- AI-powered GATE learning companion\
**Initial specialization:** GATE Computer Science and Engineering (CSE)

------------------------------------------------------------------------

## 1. Product Vision

Cognexa is an AI-powered learning companion that helps GATE aspirants
understand concepts, practice questions, organize preparation, and
continue learning over time.

Cognexa should be more than a general-purpose chatbot: it should combine
a structured, curated GATE knowledge base with conversational tutoring,
practice, and student learning progress.

**Brand tagline (working):** "Learn smarter. Understand deeper. Achieve
more."

The Cognexa name, domain, and trademarks are not yet verified for
availability.

## 2. Problem Statement

GATE aspirants may struggle to: - Understand challenging technical
concepts. - Locate syllabus-aligned and trustworthy study material. -
Practice and review previous-year questions (PYQs). - Maintain a
consistent learning sequence. - Identify topics that need more
practice. - Resume preparation after a break.

Cognexa addresses these needs through a grounded AI tutor and structured
learning experience.

## 3. Goals and Non-Goals

### Goals

1.  Offer a GATE-focused AI tutor.
2.  Maintain a structured and curated knowledge base.
3.  Ground responses in retrieved sources where available.
4.  Support topic-wise learning, practice, quizzes, and progress.
5.  Enable students to resume conversations and learning.
6.  Keep services modular and independently testable.
7.  Use TypeScript, Python, and Rust in clearly separated
    responsibilities.
8.  Build on PostgreSQL without a Supabase dependency.

### Initial non-goals

-   Training a foundation model from scratch.
-   Live classes, video conferencing, or a coaching marketplace.
-   Payments/subscriptions.
-   Supporting every GATE branch in the first release.
-   Using Rust in every component regardless of need.

## 4. Users

-   **Primary:** GATE CSE aspirants.
-   **Secondary:** Content administrators/curators.
-   **Future:** GATE students from other branches.

## 5. Functional Requirements

### 5.1 Authentication and account

-   Student registration, login, logout, and password recovery.
-   Secure authentication and authorization.
-   Students can access only their own private learning data.

### 5.2 Student dashboard

Display: - Learning progress overview. - Current and recently studied
topics. - Recommended next topic(s). - Quiz history and performance. -
Topics needing additional practice. - Recent learning activity.

### 5.3 Knowledge base and content administration

Store and organize: - GATE syllabus and syllabus versions/years. -
Branches, subjects, units, topics, and concepts. - Concept notes and
curated learning resources. - PYQs, question metadata, answer keys, and
explanations. - Source attribution, content provenance, and review
status.

Content hierarchy example:

GATE CSE → Operating Systems → Process Management → CPU Scheduling →
Round Robin

Content should be curated and verified. The system must respect
copyright and use appropriately licensed, public, or user-authorized
materials. Do not assume all PYQs or coaching materials can be freely
republished.

### 5.4 AI tutoring chatbot

The chatbot should: - Explain GATE concepts in approachable, stepwise
language. - Answer questions grounded in retrieved Cognexa
knowledge-base content. - Explain questions and solutions. - Offer
examples and related topics. - Generate practice questions, clearly
labeling AI-generated content. - Maintain context within a
conversation. - Allow students to revisit conversation history. - Cite
or identify retrieved sources when applicable. - Clearly communicate
uncertainty or missing evidence rather than inventing a verified answer.

### 5.5 Learning journey and personalization

-   Track topic progress and completion.
-   Represent topic prerequisites where relevant.
-   Recommend the next topic using prerequisite status and student
    performance.
-   Allow students to resume their learning.
-   Provide recommendations with understandable reasons.

### 5.6 Quiz and practice

-   Topic-wise practice and quizzes.
-   Multiple-choice questions in the MVP.
-   Answer submission, scoring, explanations, and review.
-   Record attempts and answer-level results.
-   Distinguish curated questions from AI-generated questions.

### 5.7 Progress records

Track: - Topics studied/completed. - Questions attempted and
correctness. - Quiz attempts and scores. - Learning sessions and
activity history. - Student-specific recommendations.

## 6. Technology and Responsibilities

### Frontend

-   React
-   TypeScript
-   Vite
-   Responsive accessible UI

### Primary application backend

-   NestJS
-   TypeScript
-   Prisma ORM
-   Owns application APIs, authentication/authorization, business rules,
    and primary data access.

### AI orchestration service

-   Python
-   FastAPI
-   LLM provider adapter
-   RAG/retrieval pipeline and tutoring orchestration
-   Intent routing and AI tool coordination

### Rust AI/performance component

-   Rust
-   Used for selected well-defined performance-intensive tasks only,
    after workload justification and benchmarking.
-   Candidate tasks: efficient text/document preprocessing or
    computational ranking/filtering.
-   Communicate with Python through a documented interface, such as
    HTTP/gRPC or PyO3 where appropriate.
-   Python remains the AI orchestrator; Rust is not required to
    duplicate LLM orchestration.

### Database and retrieval

-   PostgreSQL as the primary database.
-   Prisma for application schema and migrations.
-   pgvector for embeddings and semantic retrieval, subject to
    compatibility and implementation validation.
-   No Supabase-specific service dependency.

### Local development

-   Docker and Docker Compose.
-   Environment-based configuration.
-   Separate service configuration and health checks.

## 7. High-Level Architecture

React frontend → NestJS API → Prisma → PostgreSQL

NestJS API → Python FastAPI AI service

Python AI service → retrieval layer / PostgreSQL and pgvector\
Python AI service → LLM provider\
Python AI service → Rust component (only for designated tasks)

NestJS remains the trusted application boundary. AI service access to
user-specific information must be authorized and limited. Services must
use documented contracts and be independently testable.

## 8. Database Domain Model (initial candidates)

-   User
-   Role (if role-based access is needed)
-   GATEBranch
-   SyllabusVersion
-   Subject
-   SyllabusUnit
-   Topic
-   TopicPrerequisite
-   Concept
-   LearningResource
-   ContentSource
-   Question
-   QuestionOption
-   QuestionSolution
-   Conversation
-   Message
-   StudentTopicProgress
-   LearningSession
-   Quiz
-   QuizQuestion
-   QuizAttempt
-   QuizAttemptAnswer
-   LearningRecommendation
-   ContentEmbedding / retrieval-chunk representation

Exact schema, constraints, indexes, and relation cardinalities must be
proposed during architecture planning and approved before
implementation. Avoid needless duplication; define one source of truth
for each fact.

## 9. AI/RAG Workflow

1.  Receive student query through NestJS.
2.  Validate identity and permitted scope.
3.  Python service classifies intent and identifies likely
    branch/subject/topic.
4.  Retrieve relevant approved content and question records.
5.  Rank/filter retrieved chunks and preserve source metadata.
6.  Build a constrained prompt from query and retrieved context.
7.  Call the configured LLM through a provider adapter.
8.  Return response with relevant source references and uncertainty
    signaling.
9.  NestJS applies authorization and persists conversation/progress
    records as appropriate.

RAG should not be treated as a guarantee of correctness. Add evaluation
cases and content review.

## 10. Security, Privacy, and Reliability

-   Never store plaintext passwords.
-   Keep credentials and API keys in environment variables or a suitable
    secret manager.
-   Never commit secrets.
-   Validate inputs at service boundaries.
-   Enforce authorization for every private student record.
-   Use least-privilege database/service credentials.
-   Avoid sending unnecessary personal data to the LLM provider.
-   Document what conversation data is stored and why.
-   Add structured logs, request IDs, health checks, and actionable
    error handling.
-   AI service failures must not crash the main application.
-   Do not log secrets or sensitive conversation payloads by default.

## 11. Non-Functional Requirements

-   **Maintainability:** modular code, explicit contracts, clear
    documentation.
-   **Reliability:** graceful timeouts and failure handling between
    services.
-   **Performance:** measure API, retrieval, and model latency before
    optimization.
-   **Scalability:** services can be deployed independently as needs
    grow.
-   **Accessibility:** responsive, readable interface and
    keyboard-friendly interactions.
-   **Accuracy:** favor reviewed source material; expose provenance and
    uncertainty.
-   **Testability:** unit, integration, contract, and AI-evaluation
    tests.

## 12. Milestones

### M0 --- Product and ICM architecture planning

-   Read this PRD.
-   Apply the ICM Architect methodology to organize project context and
    architecture documentation.
-   Propose monorepo structure, service boundaries, data model,
    decisions, and task plan.
-   Human approval gate before implementation.

### M1 --- Repository foundation

-   Monorepo and service skeletons.
-   React/Vite frontend, NestJS API, Python/FastAPI AI service,
    PostgreSQL, Prisma.
-   Docker Compose, env examples, health checks, basic tests.
-   Rust workspace/module and interface proposal; avoid premature
    optimization.

### M2 --- Database and authentication

-   Approved Prisma schema and migrations.
-   Authentication, authorization, user profile.
-   Seed/development data.

### M3 --- GATE content foundation

-   Branch/syllabus/subject/topic hierarchy.
-   Content source tracking and admin/curation workflow.
-   Questions, solutions, and resources.

### M4 --- AI service and grounded chat

-   Python service, provider adapter, retrieval/RAG, source attribution.
-   Connect through NestJS.
-   Evaluation suite and uncertainty handling.

### M5 --- Learning features

-   Chat history, quizzes, progress, learning recommendations, resume
    workflow.

### M6 --- Rust integration

-   Select a concrete workload based on evidence.
-   Define interface, implement, test, and benchmark against baseline.
-   Keep Rust optional if no meaningful benefit is demonstrated.

### M7 --- Quality and deployment

-   Security review, integration and AI evaluations, observability,
    deployment documentation.

## 13. MVP Acceptance Criteria

The MVP is accepted when: 1. Student can register/login and private data
access is enforced. 2. PostgreSQL and Prisma migrations work from
documented setup. 3. GATE CSE syllabus topics and curated learning
content can be stored and retrieved. 4. Student can ask a chatbot
question through the application. 5. Python AI service retrieves
relevant content and returns a grounded response with source information
where available. 6. Uncertainty is communicated when evidence is
insufficient. 7. Conversation history is persisted and
access-controlled. 8. Student topic progress and basic quiz attempts are
recorded. 9. Services run locally using documented Docker/development
instructions. 10. Automated tests verify core API, database, service
contracts, and AI retrieval behavior. 11. Rust's role is documented and
tested if integrated; it is not marked complete solely because a
scaffold exists.

## 14. Codex Working Rules

-   Treat this PRD as product scope; architecture artifacts may clarify
    implementation but must not silently change requirements.
-   Inspect repository and ICM skill instructions before edits.
-   Work in small, reviewable milestones.
-   Do not implement the whole product in one pass.
-   Do not introduce Supabase.
-   Do not fabricate content, sources, test results, or completion
    status.
-   Create migrations and tests alongside features.
-   Do not hardcode secrets.
-   Ask before major scope or architecture changes.
-   After each milestone, report files changed, behavior implemented,
    commands run, test outcomes, limitations, and next proposed step.
-   Preserve a clear human approval gate before coding M1.

## 15. Product Vision

Cognexa should become a reliable, personalized AI learning companion for
GATE aspirants, with a structured content foundation and architecture
that can expand to other GATE branches without a wholesale rewrite.

------------------------------------------------------------------------

# Codex Prompt --- Apply ICM Architect to Cognexa

Use this prompt after placing this PRD in the repository root as
`PRD.md`.

> We are starting Cognexa, an AI-powered GATE learning companion. Use
> the ICM Architect skill/repository:
> https://github.com/RinDig/icm-architect
>
> **Important: This is architecture planning only. Do not implement
> application code yet.**
>
> 1.  Inspect the current repository and read `PRD.md` fully.
> 2.  Read the official `icm-architect` README and `SKILL.md`, plus the
>     reference files that the skill directs you to consult. Follow the
>     skill's current instructions rather than relying on a copied
>     summary.
> 3.  Determine the appropriate ICM form for this repository. Cognexa is
>     a software system that future coding agents will edit, so evaluate
>     the System map form and compose it with other forms only where
>     justified. Do not force a pipeline structure if it does not fit.
> 4.  Use ICM to create a compact, navigable agent workspace:
>     entry/routing files, root and scoped context files, architecture
>     references, decision records, task/status tracking, and templates
>     as appropriate. Keep routing/catalog files concise and put
>     detailed content in the appropriate reference files.
> 5.  Propose a monorepo architecture for React + TypeScript + Vite,
>     NestJS + Prisma, PostgreSQL, Python + FastAPI AI
>     orchestration/RAG, and a Rust performance component with a
>     documented interface. PostgreSQL must not depend on Supabase.
> 6.  Specify service boundaries, request/data flows, database-domain
>     model candidates, local development approach, testing strategy,
>     security/privacy constraints, and milestone plan. Mark unresolved
>     choices as open decisions; do not guess silently.
> 7.  Create or update only architecture/context/planning files and ICM
>     workspace structure. Do not generate application source code,
>     install dependencies, run migrations, or implement features.
> 8.  Avoid duplicating the PRD. Link to it as the product-scope source
>     of truth. Maintain one home per decision/fact.
> 9.  Run the ICM walk test: a fresh agent with no conversation memory
>     should be able to orient itself, identify the next approved task,
>     and report the current state from the repository files alone.
>     Validate links and paths where possible.
> 10. Before any application implementation, present the proposed
>     architecture and directory tree for human approval.
>
> At completion, report the files created/changed, ICM form chosen and
> why, validation performed, open decisions, and the exact next step. Do
> not claim validation or tests that were not actually run.
