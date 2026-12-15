# UI/UX skill integration

## Installed suites

- **VectorLab UI/UX Skills:** project-scoped skills for visual composition, typography, spacing, microcopy, responsive layouts, motion, and UX audit.
- **UI/UX Behaves:** project-scoped behavior rules for forms, actions, feedback, tables, tabs, dialogs, dates, charts, recovery, and state coverage.

Both suites are advisory layers around CHROMA MOTION; neither may redefine its visual language.

## Mandatory precedence

1. Accessibility, security, and functional requirements in the relevant `Documents/` specifications.
2. CHROMA MOTION design-system specifications.
3. Approved repository and frontend `AGENTS.md` instructions.
4. UI/UX Behaves behavioral standards.
5. VectorLab UI/UX Skills visual-quality and microcopy guidance.

## Workflow

For frontend work: first read the relevant `Documents/` specification for product behavior and acceptance criteria, then read `.ux-profile.md`, the applicable CHROMA MOTION standards, and existing primitives. The specifications govern features; CHROMA MOTION governs visual design. Choose the relevant UI/UX Behaves and VectorLab skills; name the VectorLab `page-patterns` pattern for a new page; implement with approved tokens; test 375px and 1280px; apply behavior-state acceptance criteria; run `ux-audit`; then complete `DESIGN_CHECKLIST.md` and review the rendered browser result.

## UI/UX Behaves mapping

UI/UX Behaves requires a mapping from its `context.state` keys to the product component library. LsFleetOps has not yet implemented its CHROMA MOTION primitives, so a concrete mapping would be speculative. Create `docs/design-system/UI_UX_BEHAVES_MAPPING.md` only when the approved component library exists, map each upstream behave key exactly once, and validate it against the upstream catalog. Until then, use the rules to define behavior and acceptance criteria, not fictional component names.

## Conflict register

| Date | Source | Conflict | Resolution |
|---|---|---|---|
| 2026-12-15 | VectorLab `anti-slop` | Broad glassmorphism ban could conflict with CHROMA MOTION Contextual Glass. | CHROMA MOTION permits limited contextual glass for map overlays and floating controls only, with contrast boundaries; this approved exception prevails. |
| 2026-12-15 | UI/UX Behaves | Upstream documentation names Claude Code as its supported plugin host. | Codex project-skill discovery and installation were verified with skills.sh; treat Codex support as technically verified locally, not upstream-documented. |

For future conflicts, add the source, affected rule, impact, CHROMA MOTION decision, and any required approval here before implementation.
