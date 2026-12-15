# Accessibility

CHROMA MOTION targets WCAG 2.2 AA. Validate normal text at 4.5:1, large text at 3:1, and meaningful control/graphic contrast at 3:1 where applicable. Do not assume bright chroma is accessible.

- Use semantic landmarks, headings, labels, table headers, and descriptive control names.
- Maintain logical tab order, visible focus, target sizes, keyboard-equivalent actions, and focus management for dialogs/drawers.
- Never use color as the only status indicator.
- Support screen-reader alternatives for charts/maps, zoom/reflow, reduced motion, and non-hover access to information.
- Validate default, empty, loading, error, disabled, offline, and stale states in Titanium Light and Carbon Dark.

Run automated checks plus keyboard, contrast, and browser-assisted manual review. Record exceptions in `DESIGN_DECISIONS.md`.
