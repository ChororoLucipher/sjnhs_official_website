---
name: school-branding-ui
description: Use when establishing or applying the school's logo-based color palette, visual identity, typography, reusable UI styling, or consistent page design.
---

# School Branding and UI Design

## Core requirement

The web application's theme must align with the colors in the user's school logo. The logo—not an arbitrary design trend—is the source for the brand palette.

## Gather required inputs

- Locate a school logo only in project files or assets already made available for this task.
- If no logo is available, ask the user to provide it.
- Do not guess the school's official colors or substitute a different school's identity.
- Ask for clarification if multiple logos or conflicting brand assets are present.
- Do not redraw, recolor, crop destructively, or otherwise alter the official logo without permission.

## Palette definition

After receiving the logo:

1. Identify its dominant and supporting colors.
2. Propose roles such as primary, secondary, accent, surface, text, and border.
3. Show the proposed palette to the user for approval when the mapping is not obvious or the choice materially affects the design.
4. Use the approved colors consistently throughout the application.
5. Check text/background contrast and preserve readability.

Do not claim exact brand color values unless they were actually measured or supplied.

## Consistent interface design

Apply the approved palette consistently to:

- Navigation and headers
- Buttons and links
- Active and selected states
- Page backgrounds and surfaces
- Cards, tables, forms, and dialogs
- Status indicators, where appropriate

Maintain consistent spacing, typography, corner treatments, and visual hierarchy. Avoid introducing unrelated colors that compete with the school identity.

## Tailwind implementation

Use Tailwind CSS utility classes directly in React JSX, in accordance with the user's requirement. Do not replace this approach with `@apply` or another styling framework unless the user explicitly approves.

## Review

Review key pages together to ensure that the design feels like one application rather than disconnected screens. Include responsive behavior and accessible contrast. Ask before making a major redesign that changes an approved direction.
