# Frontend audit and phased implementation plan

## Current assessment

The repository currently contains a newly scaffolded Next.js 16 frontend with TypeScript, Tailwind CSS, ESLint, Geist fonts, and no business modules, reusable application components, routes beyond the starter page, API integration, or existing production UI to preserve. There are no existing design tokens or application shell components. The only frontend instruction file contains Next.js version guidance; it is compatible with CHROMA MOTION and has been extended rather than replaced.

## Identified gaps

- Starter page and global styles are not a design system or fleet workspace.
- Theme persistence, semantic tokens, navigation, API client, component library, loading/error patterns, and accessibility test baseline do not yet exist.
- No backend contracts have been connected; no operational data should be represented as live until APIs are available.

## Proposed foundation

Implement semantic tokens and theme variables first, then primitives and documented component states. Build a component playground/design-system route before feature screens. Use no new dependencies unless an approved requirement cannot be met with React, CSS, or the existing Next.js stack.

## Flagship Fleet Overview composition

Use a compact borderless KPI strip, a contextual left region, a central vehicle/fleet subject workspace, a muted spatial map region, and an optional floating navigation dock. The composition is object-centric and responsive, inspired by—not copied from—the approved Fleetory reference.

## Component inventory

Initial primitives: tokens, surface, stack/grid, typography, icon button, status indicator, tooltip, button, field, panel, dock, metric, empty/loading/error states, and theme control. Later: data table, timeline, route/map workspace, vehicle viewer, chart container, and contextual object panel.

## Module migration strategy

1. Audit and preserve each incoming feature/API contract.
2. Migrate shared primitives and shell first.
3. Build Fleet Overview as the first spatial workspace.
4. Migrate tracking, trips, vehicles, drivers, maintenance, fuel/energy, analytics, then administration using patterns appropriate to each workflow.
5. Validate accessibility, performance, and real browser behavior at every stage.

## Dependencies and risks

No new dependency is required for governance or the foundation plan. Future map/chart/animation packages require license, bundle-size, accessibility, and performance review. Major risks are lack of finalized backend contracts, map-tile provider selection, fake-data presentation, contrast regressions, and heavy visualization loading.

## Proposed automated enforcement

1. Keep ESLint and TypeScript checks required in CI; add focused rules after the token architecture exists to reject raw color literals and unapproved spacing/motion values outside token files.
2. Add component tests for keyboard behavior, accessible names, and state coverage as primitives are implemented.
3. Add automated accessibility checks to component and route tests, followed by manual keyboard and contrast review for every major workflow.
4. Add visual-regression checks for Titanium Light, Carbon Dark, compact desktop, and mobile reference viewports once the design-system preview is available.
5. Enforce dependency review, bundle-size review, and a design-checklist pull-request template before map, chart, animation, or visualization packages are adopted.

## Phases

1. Audit and approval (complete for the current scaffold).
2. Tokens, themes, typography, material, motion.
3. Component library and playground.
4. Application shell, navigation, and responsive workspace layouts.
5. Fleet Overview.
6. Feature migration.
7. Browser, accessibility, performance, and regression QA.
8. Ongoing documentation and decision governance.

## Expected implementation files

Future approved work will add frontend token/theme/primitives/component/pattern/layout directories, a design-system preview route, feature modules, tests, and API client boundaries. It will modify the starter app layout and styles only after design-foundation approval.
