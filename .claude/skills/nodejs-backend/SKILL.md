---
name: nodejs-backend
description: Use when creating, modifying, reviewing, or debugging the Node.js backend, API routes, controllers, middleware, services, validation, or server-side business logic.
---

# Node.js Backend Development

## Required approach

- Use Node.js for the backend.
- Keep backend application code inside the top-level `backend/` directory.
- Inspect the existing backend structure and package configuration before proposing changes.
- Ask the user to clarify important missing requirements before implementing new endpoints or business workflows.
- Follow `CLAUDE.md` and `.claude/rules/project-corrections.md`.

## Organization

Use a clear separation of responsibilities where appropriate:

- `routes/`: endpoint definitions and route wiring
- `controllers/`: HTTP request/response coordination
- `services/`: business logic and external service interactions
- `middleware/`: authentication, authorization, validation, and shared request processing
- `config/`: non-secret application configuration and service initialization

Adapt this organization to the size and conventions of the existing project. Do not add layers that provide no meaningful benefit.

## API design

- Use predictable resource-oriented endpoints and consistent HTTP methods/status codes.
- Validate request parameters, query strings, and request bodies.
- Enforce authentication and authorization on the server for protected operations.
- Keep business logic out of route definitions where it would make the code difficult to maintain.
- Return consistent response structures and useful error messages.
- Do not expose stack traces, secrets, credentials, or sensitive internal details to clients.
- Handle asynchronous failures and unexpected errors safely.

## Supabase and secrets

- Use the Supabase skill for database-specific implementation.
- Keep privileged database operations on the backend.
- Never expose a Supabase service-role key or other privileged credential to the React frontend.
- Never access or modify `.env` files. This includes reading them to diagnose configuration.
- If a required environment variable is missing or unclear, tell the user its variable name and purpose without inspecting protected files. The user must configure it.
- Do not hardcode credentials in source code, tests, examples, or logs.

## Security and reliability

Consider input validation, authorization, safe error handling, rate limiting, and protection against common web vulnerabilities according to the feature's risk and requirements. Do not claim a security review was completed unless it was actually performed.

## Before finishing

- Verify endpoint behavior with available tests or safe checks, without touching `.env` files.
- State which checks were actually run and any that remain.
- Summarize API changes and any frontend contract changes.
