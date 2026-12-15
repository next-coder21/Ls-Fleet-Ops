# LsFleetOps repository instructions

## Design governance

CHROMA MOTION v1.0.0 is the mandatory visual and interaction system for all frontend work. Read `docs/design-system/CHROMA_MOTION.md` and the applicable standards before changing `frontend/`.

- Preserve the foundation and chromatic signal palettes through centralized semantic tokens; do not hardcode visual values in components.
- Build custom, accessible components. Do not add shadcn/ui or generic SaaS dashboard patterns.
- Prefer object-centric, spatial layouts with deliberate information hierarchy; avoid card grids, decorative gradients, excessive borders, glow, and unsupported/fake operational claims.
- Support Titanium Light and Carbon Dark, respect reduced motion, and target WCAG 2.2 AA.
- Preserve API contracts and business behavior. Major visual architecture or design-system changes require a documented plan and approval before implementation.
- Complete `docs/design-system/DESIGN_CHECKLIST.md` before closing frontend work.

## Product feature authority

`Documents/` is the authoritative source for LsFleetOps product scope and functionality. Before implementing or changing a feature, workflow, API contract, data model, role/permission rule, integration, or acceptance criterion, read the relevant document(s) in `Documents/`.

- Use these documents for **what the product must do**: domain behavior, modules, requirements, security, APIs, data architecture, test expectations, and delivery scope.
- Do **not** treat the documents as visual-design authority. CHROMA MOTION and the approved design-system standards govern **how the product looks and feels**.
- If a requested feature conflicts with, or is absent from, the applicable source document, stop and surface the discrepancy rather than inventing product behavior.

## Frontend skill hierarchy

For relevant frontend work, read and apply project skills from `.agents/skills/` in this order:

1. Accessibility, security, and functional requirements in the applicable `Documents/` specifications.
2. CHROMA MOTION standards in `docs/design-system/`.
3. This repository's approved AGENTS.md instructions.
4. UI/UX Behaves for interaction behavior, states, validation, recovery, and feedback.
5. VectorLab UI/UX Skills for visual refinement, composition, and microcopy.

CHROMA MOTION prevails whenever a lower-priority skill conflicts. Document the conflict and resolution in `docs/design-system/SKILL_INTEGRATION.md` and do not silently alter approved tokens or architecture.

For every frontend implementation or redesign, read `.ux-profile.md`, select the applicable UI/UX Behaves and VectorLab skills, and validate against all three systems. Before a new page, name its `page-patterns` pattern; before completion, run the VectorLab `ux-audit` and the CHROMA MOTION checklist.

## Scope discipline

Keep secrets in ignored `.env` files. Do not modify backend contracts, database schema, or business logic for styling alone.
