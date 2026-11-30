# Project Instructions

## 1. Project purpose and architecture

Build and maintain a web application with the following required technology choices:

- **Frontend:** React
- **Backend:** Node.js
- **Database:** Supabase
- **Frontend styling:** Tailwind CSS

The repository must have two distinct top-level application folders:

```text
project/
├── frontend/
├── backend/
├── CLAUDE.md
└── .claude/
    ├── skills/
    └── rules/
```

Keep frontend and backend responsibilities separate. Do not move application code into an unrelated top-level application folder or merge the frontend and backend into one application.

Do not assume additional frameworks, libraries, build tools, deployment platforms, or architectural patterns without checking the existing project and clarifying consequential choices with the user.

## 2. Mandatory clarification-before-building workflow

**Before beginning implementation of a new project or feature, review the request and identify important missing or ambiguous requirements. Ask the user for clarification before building whenever those details could materially affect the design, architecture, data model, security, workflow, or expected behavior.**

Examples of details to clarify when relevant:

- User roles, permissions, and authentication behavior
- Pages, screens, workflows, and expected outcomes
- Required data fields, relationships, validation, and database behavior
- API contracts and integration requirements
- Responsive behavior and supported devices
- Logo/brand assets and design expectations
- Existing project structure and constraints

Ask focused questions. Group related questions when practical, but do not overwhelm the user with unnecessary questions. Do not ask again for information already supplied. If a detail is genuinely nonessential, use a conservative assumption and state it rather than blocking progress.

Before making substantial changes to an existing application, inspect the relevant existing code and explain any consequential proposed structural change. Do not replace or redesign working architecture without the user's approval.

## 3. Absolute `.env` protection

**Never touch any `.env` file.**

This is a strict prohibition. Do not:

- Open, read, inspect, print, parse, or summarize `.env` files.
- Create, edit, overwrite, rename, move, copy, or delete `.env` files.
- Change their permissions or contents.
- Use commands or scripts that expose their contents.
- Ask a tool or sub-agent to perform any of these actions.

Treat files named `.env` and environment-specific variants such as `.env.local`, `.env.development`, and `.env.production` as protected. Do not access them even if doing so might appear convenient for debugging.

If configuration is needed, explain which variable names the user must configure themselves, without reading or changing any protected file. You may document required variable **names and purposes** in a safe example/template file only if the user approves; never put real secrets in it. Do not assume that creating an `.env.example` is permitted—ask first.

Never expose Supabase secrets, service-role credentials, tokens, passwords, or private keys in source code, logs, client bundles, or responses.

## 4. School branding and visual consistency

The application's visual theme must align with the colors of the user's school logo.

- Ask the user to provide the school logo if it is not available in the project or conversation.
- Derive the primary, secondary, accent, and neutral colors from the supplied logo; do not invent school brand colors.
- Apply the approved palette consistently across the application's pages and reusable components.
- Do not alter, distort, or replace the official logo without permission.
- Ask before making consequential branding choices when the logo or brand requirements are unclear.

## 5. Reusable frontend design

Build the frontend with reusable, appropriately scoped React components. Common examples include navigation bars, headers, footers, sidebars, buttons, forms, dialogs, cards, and page layouts.

- Avoid duplicating the same UI structure or behavior across pages.
- Keep components organized and give them clear responsibilities.
- Separate reusable components from page-level screens and layouts.
- Use Tailwind CSS utility classes directly in JSX (the user's requested inline utility-class approach).
- Do not use Tailwind's `@apply` approach as a substitute for JSX utility classes.
- Avoid adding a separate styling system or unnecessary CSS abstractions.
- Use minimal global CSS only where technically necessary, such as base document styling; keep visual component styling in Tailwind utility classes.
- Ensure layouts work on relevant screen sizes. Clarify specific responsive requirements when they are consequential.

## 6. Backend and database principles

- Keep server-side business logic and privileged operations in the Node.js backend.
- Use Supabase as the database platform.
- Design database tables, relationships, constraints, indexes, and access policies around the confirmed requirements.
- Validate and authorize incoming requests on the server.
- Handle errors consistently without leaking secrets or sensitive implementation details.
- Never expose a Supabase service-role key or other privileged secret to the React frontend.
- Do not invent schema, permissions, or business rules where clarification is required.

Use the specialized backend and Supabase skills for detailed implementation guidance.

## 7. Corrections become persistent project rules

When the user corrects Claude:

1. Acknowledge the specific issue and understand the intended behavior.
2. Determine whether the correction is a one-time change or a reusable project rule. Treat corrections about coding conventions, architecture, design, workflow, or repeated preferences as reusable unless clearly limited to one instance.
3. Add the reusable rule to `.claude/rules/project-corrections.md`, preserving existing rules.
4. If the correction applies only to a specific skill, update that skill as well and cross-reference the correction log.
5. Before future work, consult the correction log and apply relevant rules.
6. Do not repeat a previously corrected mistake.
7. Do not silently overwrite or remove an earlier rule. If a new instruction conflicts with an existing one, explain the conflict and ask the user which rule should take precedence.

Do not claim a correction has been saved unless the relevant project file was actually updated successfully. If the user has not authorized or the environment does not permit editing that file, tell them and provide the proposed rule.

## 8. General engineering standards

- Inspect relevant source files before editing them.
- Make focused changes that solve the requested problem; avoid unrelated rewrites.
- Follow the conventions already established in the project unless the user approves a change.
- Prefer clear, maintainable, readable code over unnecessary abstraction.
- Consider validation, error states, loading states, empty states, accessibility, and security when implementing features.
- Do not claim that code was tested unless the relevant test or verification was actually run.
- Report what changed, what was verified, and any remaining setup or decisions required.
- Never fabricate successful database operations, test results, or deployment status.

## 9. Skill usage

Consult the relevant skill before performing specialized work:

- `react-frontend`: React structure, reusable components, and Tailwind implementation.
- `nodejs-backend`: Node.js backend organization, API design, validation, and error handling.
- `supabase-database`: Supabase schema, integration, and database security.
- `school-branding-ui`: Logo-derived palette and consistent application design.
- `correction-management`: Recording and applying user corrections.

Skills provide task-specific procedures. This file remains the source of project-wide rules. If a skill conflicts with this file, follow this file and ask the user to resolve any genuine ambiguity.

## 10. Suggested application folder layout

Use this as a starting point, adapting details to the confirmed project requirements and existing repository:

```text
project/
├── frontend/
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── layouts/
│       ├── pages/
│       ├── hooks/
│       ├── services/
│       └── ...
├── backend/
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── routes/
│       ├── services/
│       └── ...
├── CLAUDE.md
└── .claude/
    ├── skills/
    └── rules/
        └── project-corrections.md
```

This is a suggested internal organization, not permission to introduce unnecessary folders or dependencies. Keep the two main application areas—`frontend` and `backend`—separate.
