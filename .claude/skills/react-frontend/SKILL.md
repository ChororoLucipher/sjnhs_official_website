---
name: react-frontend
description: Use when creating, modifying, reviewing, or debugging the React frontend, its pages, reusable components, layouts, or Tailwind CSS styling.
---

# React Frontend Development

## Required approach

- Use React for the frontend.
- Keep frontend application code inside the top-level `frontend/` directory.
- Inspect the existing frontend structure and package configuration before proposing changes.
- Ask the user to clarify important missing requirements before implementing a new page, workflow, or feature.
- Follow `CLAUDE.md` and `.claude/rules/project-corrections.md` first.

## Component architecture

- Build reusable components for UI elements that appear in multiple places.
- Common shared components may include navigation bars, headers, footers, sidebars, buttons, inputs, dialogs, tables, cards, and page layouts.
- Keep shared components in a clearly organized components directory.
- Keep page-level screens separate from shared components.
- Use layouts to compose common page structures.
- Keep components focused and avoid giant components that mix unrelated responsibilities.
- Avoid duplicating markup and behavior. Extract a shared component when repetition is meaningful.
- Do not create abstractions for one-off elements without a clear benefit.

## Tailwind CSS styling

The user's required approach is to use Tailwind utility classes directly in JSX.

Preferred:

```jsx
function SchoolNav() {
  return (
    <nav className="flex items-center justify-between px-4 py-3">
      {/* Navigation content */}
    </nav>
  );
}
```

Avoid using `@apply` to move component styling out of JSX. Do not introduce CSS modules, styled-components, or another styling framework unless the user explicitly approves.

Minimal global CSS may be used for technically necessary document-level defaults, but component appearance should primarily be expressed with Tailwind utility classes in JSX.

## Branding

- Use the palette derived from the supplied school logo and approved by the user.
- Apply the palette consistently to navigation, buttons, links, active states, backgrounds, borders, and other interface elements.
- Do not guess the school's official colors. Request the logo or approved color values if missing.
- Do not modify the logo asset without permission.

## UI quality

Consider, where relevant:

- Responsive layouts and mobile navigation
- Accessible labels and keyboard interaction
- Clear hover, focus, active, disabled, and selected states
- Loading, empty, success, and error states
- Show loading only during a real backend delay, and never let it hold back the page (see `.claude/rules/project-corrections.md`, 2026-11-30)
- Form validation and helpful feedback
- Consistent spacing, typography, and visual hierarchy

Do not add screens, interactions, or design elements that change the requested workflow without confirming them.

## API integration

- Keep API calls and frontend service logic organized rather than scattering request code throughout page components.
- Never put privileged Supabase credentials or server secrets in frontend code.
- Coordinate API request and response shapes with the backend implementation.
- Handle loading and error states honestly.

## Before finishing

- Check that reusable components are actually reused.
- Check that Tailwind utility classes are used directly in JSX.
- Check that the approved school palette is applied consistently.
- Report files changed and verification performed. Do not claim tests passed unless they were run.
