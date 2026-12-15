# Design review checklist

Before closing frontend work, confirm:

- [ ] Applicable AGENTS.md and design standards were read.
- [ ] Existing primitives/tokens were reused or a documented new primitive was approved.
- [ ] No hardcoded visual values or shadcn/ui were introduced.
- [ ] Titanium Light and Carbon Dark render correctly without theme flash.
- [ ] Layout is responsive, keyboard-navigable, and works at zoom.
- [ ] Focus, contrast, semantics, labels, and reduced motion meet WCAG 2.2 AA intent.
- [ ] All applicable interaction, loading, empty, error, offline, and stale states exist.
- [ ] Data/visualizations are factual, understandable, and have accessible alternatives.
- [ ] API contracts and business behavior are unchanged unless explicitly approved.
- [ ] Lint, relevant tests, and actual browser rendering were checked.
- [ ] Performance impact and lazy-loading needs were assessed.
- [ ] Documentation, decisions, and changelog are updated when the system changes.
