---
name: supabase-database
description: Use when designing or changing Supabase database schemas, tables, relationships, queries, policies, authentication integration, or Node.js Supabase client usage.
---

# Supabase Database Integration

## Required approach

- Use Supabase as the application's database platform.
- Clarify data requirements before designing consequential tables, relationships, constraints, or access rules.
- Inspect existing schema and integration code when available before proposing changes.
- Follow `CLAUDE.md` and `.claude/rules/project-corrections.md`.

## Schema design

Before implementation, establish the required entities, fields, relationships, uniqueness rules, nullability, lifecycle, and expected query patterns.

Use appropriate:

- Primary and foreign keys
- Data types and constraints
- Unique constraints
- Indexes for demonstrated query needs
- Timestamps and audit fields when justified
- Referential actions that match the confirmed business rules

Do not invent business rules or destructive schema changes. Explain migrations and their effects before applying them. Obtain user approval for destructive or data-loss operations.

## Security and access

- Apply least-privilege access.
- Consider Row Level Security (RLS) for tables exposed through Supabase client access.
- Define policies based on confirmed user roles and data ownership rules.
- Never assume that hiding a UI element is sufficient authorization.
- Never expose the Supabase service-role key or other privileged credentials to the browser.
- Keep privileged operations in the Node.js backend.
- Never place secrets in source code, frontend bundles, screenshots, logs, or responses.

## Environment-file prohibition

Never read, inspect, create, edit, copy, move, rename, or delete `.env` files or environment-specific variants.

If configuration is needed, tell the user the required variable names and their purposes. The user must configure them. Do not inspect existing environment files to discover values.

## Queries and integration

- Use the appropriate Supabase client in the appropriate runtime.
- Keep database access organized and handle errors explicitly.
- Validate data before writing it.
- Select only the fields needed for a task where practical.
- Use pagination for potentially large result sets.
- Consider transaction-like consistency and failure handling for multi-step workflows.
- Do not claim a database migration, query, or write succeeded unless its result was verified.

## Before finishing

Summarize schema, policy, query, and integration changes. Identify any SQL or dashboard actions the user must perform and distinguish proposed changes from changes actually applied.
