# Product Requirements Document (PRD)

# GATE AI Learning Assistant

**Version:** 1.0\
**Status:** Initial Specification\
**Project Type:** AI-Powered Educational Web Application

------------------------------------------------------------------------

## 1. Product Overview

### 1.1 Product Name

GATE AI Learning Assistant (Working Name)

### 1.2 Vision

Build an intelligent, personalized learning platform for students
preparing for the Graduate Aptitude Test in Engineering (GATE).

The platform should act as an AI-powered study companion that helps
students understand concepts, practice questions, maintain learning
progress, and continue their preparation efficiently.

The AI assistant must use a structured and verified knowledge base
rather than relying entirely on the language model's internal knowledge.

### 1.3 Problem Statement

GATE aspirants often face difficulties with: - Understanding complex
technical concepts. - Finding relevant previous-year questions. -
Maintaining consistent learning schedules. - Identifying weak
subjects. - Tracking preparation progress. - Revisiting previously
learned concepts. - Finding reliable explanations.

The application aims to solve these problems through a conversational AI
learning experience.

------------------------------------------------------------------------

## 2. Product Goals

The application must:

1.  Provide an AI tutor specifically designed for GATE preparation.
2.  Maintain a structured database of GATE learning materials.
3.  Answer student questions using relevant knowledge-base content.
4.  Provide personalized learning recommendations.
5.  Track student progress.
6.  Support quizzes and practice questions.
7.  Allow students to resume their learning.
8.  Be modular, scalable, and maintainable.
9.  Use a multi-language backend architecture with TypeScript, Python,
    and Rust.

### 2.1 Non-Goals for the Initial Release

The MVP will not: - Train a foundation AI model from scratch. - Provide
a complete online coaching platform. - Include live classes or video
conferencing. - Include payment or subscription systems. - Depend on
Supabase-specific services. - Require Rust for every backend operation.

------------------------------------------------------------------------

## 3. Target Users

### Primary User

Students preparing for GATE Computer Science and Engineering.

### Secondary Users

-   Students from other GATE branches in future.
-   Content administrators responsible for maintaining learning
    materials.

------------------------------------------------------------------------

## 4. Core Features

### 4.1 Student Authentication

Students must be able to: - Register an account. - Log in. - Log out. -
Reset forgotten passwords. - Access their personal learning dashboard.

Authentication must be secure and implemented through the backend.

### 4.2 Student Dashboard

The dashboard should display: - Overall learning progress. - Current
learning subject. - Recently studied topics. - Recommended next
topics. - Quiz performance. - Weak topics. - Learning history.

### 4.3 GATE Knowledge Base

The application must maintain structured information including:

-   GATE syllabus.
-   Subjects.
-   Units and topics.
-   Concepts and explanations.
-   Previous-year questions.
-   Answer keys.
-   Question explanations.
-   Learning resources.

Content must be organized hierarchically.

Example:

GATE CSE → Operating Systems → Process Management → CPU Scheduling →
Round Robin Scheduling

### 4.4 AI Chatbot

The chatbot must:

-   Answer GATE-related questions.
-   Explain concepts in beginner-friendly language.
-   Provide step-by-step explanations.
-   Retrieve relevant material from the knowledge base.
-   Explain previous-year questions.
-   Recommend related topics.
-   Generate practice questions.
-   Maintain conversation context.
-   Allow students to continue previous conversations.

If the knowledge base does not contain sufficient information, the
assistant must communicate uncertainty instead of fabricating a verified
answer.

### 4.5 Personalized Learning

The application should:

-   Track topics completed by each student.
-   Recommend topics based on prerequisites.
-   Identify topics where the student needs additional practice.
-   Suggest a learning sequence.
-   Allow students to resume their learning.

### 4.6 Quiz System

Students must be able to: - Attempt topic-wise quizzes. - Answer
multiple-choice questions. - View correct answers. - Read
explanations. - Track scores. - Review previous attempts.

### 4.7 Progress Tracking

The system should record: - Topics completed. - Questions attempted. -
Correct and incorrect answers. - Quiz scores. - Learning sessions. -
Student learning history.

------------------------------------------------------------------------

## 5. Technology Stack

### Frontend

-   React
-   TypeScript
-   Vite
-   Responsive CSS/UI framework

### Main Backend

-   NestJS
-   TypeScript
-   Prisma ORM

### AI Backend

-   Python
-   FastAPI
-   AI agent orchestration framework, selected during implementation
-   LLM provider integration

### Performance Engine

-   Rust
-   Tokio where asynchronous processing is appropriate
-   PyO3 or HTTP/gRPC communication between Rust and Python

Rust will initially be used for selected performance-intensive
workloads. Its adoption must be justified by the workload and testing.

### Database

-   PostgreSQL
-   Prisma ORM for the primary application database
-   pgvector for semantic retrieval

### Infrastructure

-   Docker
-   Docker Compose for local development
-   Environment-based configuration

The architecture must not require Supabase.

------------------------------------------------------------------------

## 6. System Architecture

The application must follow a modular architecture.

React Frontend → NestJS Backend → Prisma ORM → PostgreSQL

NestJS Backend → Python AI Service

Python AI Service → LLM Provider → Knowledge Retrieval → Rust
Performance Engine

Python AI Service → NestJS Backend

The NestJS backend must remain the primary application API.

The Python service is responsible for AI orchestration.

The Rust engine is responsible for selected performance-oriented
operations.

The AI service must not bypass application authorization rules when
retrieving student-specific data.

------------------------------------------------------------------------

## 7. Database Requirements

The database must support the following entities.

### Core Entities

-   User
-   Role
-   Subject
-   SyllabusUnit
-   Topic
-   Concept
-   Question
-   Answer
-   QuestionExplanation
-   LearningResource
-   Conversation
-   Message
-   StudentProgress
-   Quiz
-   QuizAttempt
-   QuizAttemptAnswer
-   LearningRecommendation

### Relationships

-   A subject contains multiple syllabus units.
-   A syllabus unit contains multiple topics.
-   A topic contains multiple concepts.
-   A topic can contain multiple questions.
-   A user can have multiple conversations.
-   A conversation contains multiple messages.
-   A user can have multiple progress records.
-   A quiz contains multiple questions.
-   A user can have multiple quiz attempts.

Use Prisma schema definitions and database migrations.

All database relationships must be explicitly defined.

------------------------------------------------------------------------

## 8. AI Agent Requirements

The AI agent must operate through a structured workflow.

1.  Receive the student's question.
2.  Determine the intent.
3.  Identify the relevant GATE subject and topic.
4.  Retrieve relevant knowledge-base content.
5.  Rank and filter retrieved content.
6.  Construct the LLM prompt using retrieved content.
7.  Generate a response.
8.  Return the response to the NestJS backend.
9.  Store the conversation when appropriate.

The AI must support different intents:

-   Concept explanation.
-   Previous-year question explanation.
-   Quiz generation.
-   Learning recommendations.
-   Topic clarification.
-   Progress-related learning assistance.

The LLM provider must be replaceable without requiring major
architectural changes.

------------------------------------------------------------------------

## 9. Rust Integration Requirements

Rust must be treated as an independent performance component.

Potential responsibilities:

-   Efficient document preprocessing.
-   High-performance text processing.
-   Ranking or filtering retrieved content.
-   Computationally intensive background tasks.

Python must communicate with Rust using a clearly defined interface.

Rust must not duplicate the entire AI orchestration layer.

The Rust implementation should be introduced incrementally and tested
against a Python baseline.

------------------------------------------------------------------------

## 10. Security Requirements

-   Passwords must never be stored in plaintext.
-   API keys must be stored in environment variables.
-   Secrets must never be committed to Git.
-   Authentication must be implemented securely.
-   Students must only access their own private learning data.
-   Input validation must be implemented.
-   Database access must follow authorization rules.
-   Production configuration must be separated from development
    configuration.

------------------------------------------------------------------------

## 11. Non-Functional Requirements

### Maintainability

The codebase must use modular architecture and clear separation of
concerns.

### Scalability

AI services and performance components must be independently deployable.

### Reliability

Failures in the AI service must not crash the main application.

### Performance

The system must measure API latency, retrieval latency, and AI response
latency.

### Usability

The interface must be responsive and easy to navigate.

### Accuracy

AI responses should be grounded in the verified knowledge base whenever
applicable.

### Observability

The application must include structured logging and useful error
reporting.

------------------------------------------------------------------------

## 12. Development Milestones

### Phase 1 --- Project Foundation

-   Initialize repository.
-   Configure frontend.
-   Configure NestJS backend.
-   Configure PostgreSQL.
-   Integrate Prisma.
-   Configure Docker.
-   Establish environment configuration.

### Phase 2 --- Database and Authentication

-   Create Prisma schema.
-   Implement migrations.
-   Implement authentication.
-   Create user management.
-   Create syllabus entities.

### Phase 3 --- Knowledge Base

-   Implement subjects and topics.
-   Implement question bank.
-   Implement learning resource management.
-   Add content ingestion foundation.

### Phase 4 --- AI Service

-   Create Python FastAPI service.
-   Integrate LLM provider.
-   Implement retrieval-augmented generation.
-   Implement chatbot API.
-   Connect AI service to NestJS.

### Phase 5 --- Rust Engine

-   Create Rust module.
-   Implement an initial performance-oriented task.
-   Establish Python-Rust communication.
-   Benchmark and test.

### Phase 6 --- Learning Features

-   Implement quizzes.
-   Implement progress tracking.
-   Implement personalized recommendations.
-   Implement conversation history.

### Phase 7 --- Testing and Deployment

-   Unit tests.
-   Integration tests.
-   AI evaluation tests.
-   Security checks.
-   Docker deployment.
-   Production configuration.

------------------------------------------------------------------------

## 13. MVP Acceptance Criteria

The MVP will be considered functional when:

1.  A student can register and log in.
2.  The application stores data in PostgreSQL.
3.  Prisma migrations run successfully.
4.  GATE subjects and topics can be stored and retrieved.
5.  A student can ask a question through the chatbot.
6.  The Python AI service can retrieve relevant learning content.
7.  The AI can generate a grounded response.
8.  Chat history can be stored.
9.  Student progress can be tracked.
10. The application runs locally using documented setup instructions.
11. Backend and AI services can be tested independently.
12. Rust integration has a defined interface and at least one tested use
    case before being treated as complete.

------------------------------------------------------------------------

## 14. Codex Development Instructions

Codex must:

-   Treat this PRD as the source of truth.
-   Build the application incrementally.
-   Never generate the entire application in one uncontrolled step.
-   Inspect the current repository before modifying files.
-   Create a clear monorepo structure.
-   Use TypeScript for the main backend.
-   Use Python for AI orchestration.
-   Use Rust for dedicated performance components.
-   Use PostgreSQL with Prisma for the primary database.
-   Avoid introducing Supabase dependencies.
-   Create database migrations.
-   Write tests for implemented functionality.
-   Maintain documentation.
-   Explain major architectural decisions.
-   Never hardcode credentials.
-   Never mark a feature as complete without verification.
-   Ask for clarification when requirements conflict or are ambiguous.

After each milestone, provide: - Files created or modified. - Features
implemented. - Commands to run. - Tests performed. - Known
limitations. - Recommended next milestone.

------------------------------------------------------------------------

## 15. Final Product Vision

The final product should be a complete AI-powered GATE learning platform
that acts as a personalized study companion.

The platform should eventually support multiple GATE branches, adaptive
learning, intelligent question recommendations, and advanced student
analytics.

The architecture must be designed so that these capabilities can be
introduced without rewriting the entire application.
