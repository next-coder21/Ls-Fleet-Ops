# Design decisions

## Approved decisions

| ID | Decision | Status |
|---|---|---|
| CM-001 | CHROMA MOTION v1.0.0 is the sole frontend design language. | Approved |
| CM-002 | Titanium Light is the default and Carbon Dark is required. | Approved |
| CM-003 | Geist and Geist Mono are the standard typefaces. | Approved |
| CM-004 | Next.js, TypeScript, Tailwind CSS, and custom components remain the frontend stack. | Approved |
| CM-005 | shadcn/ui and generic dashboard templates are prohibited. | Approved |
| CM-006 | Fleetory is composition inspiration only, never a branding or layout copy source. | Approved |
| CM-007 | Login screen exception: user explicitly approved matching the supplied login mockup (Volt `#B6FF38` primary Sign in CTA in Light Mode, input icons, floating preview KPI cards, `Remember me`, `Forgot password?`, and `Continue with SSO` placeholder) as an override to `.ux-profile.md` and `Documents/` scope until auth APIs are wired. | Approved (User Override) |
| CM-008 | Super Admin Dashboard exception: user explicitly approved building the post-login `/dashboard` screen (`Fleet Operations Command`) to match the supplied Super Admin mockup (persistent sidebar, top bar, `Finance` nav item, and simulated operational telemetry/map/chart data) as an override to `Documents/` role/module scope and `CHROMA_MOTION.md` until backend APIs are wired. | Approved (User Override) |

## Change process

Any proposed foundational change records its reason, affected components, visual/functional impact, accessibility implications, migration work, required approval, and documentation updates. Do not silently bypass a conflict; log it here and seek approval.
