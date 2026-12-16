# Design System

## Design direction

Pocket Folio should feel like a premium, calm, personal utility: minimal, crisp, reassuring, and quick to use.

Use the supplied visual references as inspiration:
- Stacked information cards on the home screen.
- Distinct category treatments for Identity, Work, Pay, and PF.
- Pull-out/reveal interactions for card details.
- A clear "Grab a Set" interaction.
- A compact custom field builder.
- A clean one-page profile/export preview.

Do not reproduce reference screens mechanically. Improve consistency, accessibility, and responsive behavior.

## Design principles

1. Data first: field labels and values should be easy to scan.
2. Privacy visible: masked sensitive values by default.
3. Low visual noise: consistent spacing and restrained colour.
4. Predictable interactions: reveal, copy, edit, and delete controls behave consistently.
5. Accessible: adequate contrast, semantic labels, keyboard support on web, and scalable text.
6. Responsive: layouts adapt rather than simply stretching a phone screen.

## Theme tokens

Create centralized tokens for:
- Primary purple and supporting lavender.
- Neutral background/surface/text/border colours.
- Semantic category colours for ID, Work, Pay, and PF.
- Success, warning, error, and informational colours.
- Typography sizes/weights/line heights.
- Spacing scale.
- Card radius, input radius, elevation, and focus ring.
- Light and dark themes.

Exact token values should be selected from the visual references during M0/M2 and stored centrally. Avoid inline magic numbers and arbitrary per-screen colours.

## Responsive behavior

| Width/context | Navigation | Layout |
|---|---|---|
| Phone | Bottom navigation | Single-column cards and sheets |
| Tablet | Navigation rail | Adaptive two-column content |
| Desktop/web | Sidebar | Main content with optional detail pane |
| Narrow browser | Compact navigation | Reflowed single-column layout |

Use Flutter adaptive layout primitives and breakpoints centralized in the design system.

## Core components

- AppScaffold
- AppNavigation
- CategoryCard
- VaultFieldTile
- SensitiveValue
- CopyValueButton
- RevealValueControl
- EmptyState
- SearchField
- FieldEditor
- FieldTypeSelector
- SetCard
- SetFieldPicker
- ConfirmDeleteDialog
- LockScreen

## Motion

Use short, purposeful transitions. Card pull-out/reveal should communicate hierarchy and state, not delay access. Respect reduced-motion preferences where available.

## Accessibility

- Provide semantic labels for icon-only controls.
- Support keyboard navigation and focus visibility on Web.
- Do not communicate category or security state using colour alone.
- Maintain usable touch targets.
- Ensure masked/revealed states are announced meaningfully to assistive technology.
