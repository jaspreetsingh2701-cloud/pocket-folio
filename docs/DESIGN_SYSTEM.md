# Design System

## Direction
A calm, premium personal utility: minimal, crisp, accessible, and quick to use. Keep information easy to scan and privacy states obvious.

## Principles
- Data first; clear labels and readable values.
- Mask sensitive values by default.
- Consistent spacing, restrained colour, and low visual noise.
- Predictable reveal, copy, edit, and delete interactions.
- Responsive layouts for phone, tablet, and desktop.
- Accessible contrast, keyboard support, semantic labels, and touch targets.

## Tokens
Centralize colour, typography, spacing, radii, elevation, focus, and light/dark themes. Define category and semantic colours as tokens; avoid per-screen magic values.

## Layout
| Context | Navigation | Layout |
|---|---|---|
| Phone | Bottom navigation | Single column |
| Tablet | Navigation rail | Adaptive columns |
| Desktop | Sidebar | Content with optional detail pane |

Use responsive CSS breakpoints and shared layout components.

## Components
AppScaffold, AppNavigation, CategoryCard, VaultField, SensitiveValue, RevealControl, CopyButton, SearchField, FieldEditor, SetCard, EmptyState, and ConfirmDialog.

## Motion and accessibility
Use short, purposeful transitions and respect reduced-motion preferences. Label icon-only controls, preserve visible focus, support keyboard navigation, and announce masked/revealed state changes.
