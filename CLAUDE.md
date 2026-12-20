# Wild Crocus site

Rebuild of wildcrocus-hbt.com (Nicole Duxbury, Minneapolis). Pure client SPA + hosted Supabase. EN/ES.

@~/.claude/AGENTS-COMPACT.md

## Read first
- `docs/PLAN.md`: decisions + build order. Update decision log when a decision changes.
- `docs/ARCHITECTURE.md`: layers, data flow, routes.
- `docs/RUNBOOK.md`: commands, push to Supabase, deploy handoff.
- `docs/BACKLOG.md`: open defects + deferred work.

## Rules
- TDD. Gate change = fixture test in `scripts/gates.test.ts` seen failing first.
- `pnpm verify` green before push (pre-push hook runs it).
- No Docker. Migrations written locally, tested on Homebrew Postgres (`pnpm test:sql`), then pushed to hosted Supabase.
- Migrations append-only once pushed. Before first push, editing in place OK.
- User owns Vercel deploys: never deploy, link, or set env there. Supabase (ref `grrbhmaqpkdmxifrhqcf`): Claude manages (user authorized 2026-12-20).
- Features never import features; compose in `app/`. Only `features/*/api`, `src/api`, `src/lib` touch Supabase (ESLint enforced).
- CSS Modules only. Component CSS uses tokens only (`check:tokens`). Palette lives in `tokens/brand-wildcrocus.css`.
- All UI strings in `locales/{en,es}.json`; parity test enforces.
- Writes deterministic: no `onMutate` (`check:deterministic`).
