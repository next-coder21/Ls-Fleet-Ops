<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## CHROMA MOTION frontend rules

Read `../docs/design-system/CHROMA_MOTION.md`, the task-relevant standards, and existing reusable components before frontend work.

For feature behavior, workflows, roles, API-backed data, and acceptance criteria, read the relevant specification in `../Documents/` first. Those documents define product requirements only; CHROMA MOTION defines visual design.

- CHROMA MOTION v1.0.0 and Spatial Chromatic Minimalism are mandatory.
- Use centralized semantic tokens for color, type, spacing, radius, elevation, and motion. Never hardcode these values in feature components.
- Build accessible custom UI; do not add shadcn/ui, generic admin templates, fake operational data, or unsupported functionality.
- Use Titanium Light and Carbon Dark themes, keyboard-accessible controls, visible focus, semantic HTML, and reduced-motion alternatives.
- Prefer object-centric, asymmetric layouts where they help operations. Avoid excessive cards, borders, gradients, neon glow, and decorative effects.
- Reuse existing design-system primitives first. New foundational patterns or design-language changes require an approved plan and documentation update.
- Before completion, perform the checks in `../docs/design-system/DESIGN_CHECKLIST.md`, including an actual browser rendering review.

## Required UI/UX skill application

The project skills in `../.agents/skills/` supplement, never replace, the approved specifications or CHROMA MOTION. Follow this precedence: accessibility/security/functionality from `../Documents/`; CHROMA MOTION; project AGENTS.md; UI/UX Behaves; VectorLab.

- Read `../.ux-profile.md` before UI or microcopy work.
- Use UI/UX Behaves for behavior keys, component/screen states, validation, feedback, undo/recovery, and usability acceptance criteria.
- Use VectorLab for visual refinement, composition, typography, spacing, microcopy, viewport checks, and pre-flight `ux-audit`.
- Before page markup, read `page-patterns` and name the pattern. Verify viewports at 375px and 1280px before completion.
- If either skill conflicts with approved CHROMA MOTION tokens, materials, typography, spatial composition, or architecture, preserve CHROMA MOTION and record the resolution in `../docs/design-system/SKILL_INTEGRATION.md`.
