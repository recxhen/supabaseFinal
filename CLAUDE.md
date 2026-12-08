# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Campus Facility Platform (校園設施管理平台): Vite + React 18 + TypeScript SPA on Supabase (Auth, Postgres, RLS). The database side is finished and tested; this repo's `src/` is the frontend. Docs are in Chinese. If docs conflict, **ERD.md wins**.

- `ERD.md` (v3), `PROJECT_SPECIFICATION.md`, `REACT_FRONTEND_GUIDE.md`: authoritative specs.
- `data setup.sql`: the full schema, triggers, views and RLS policies as applied in Supabase.
- `DEVELOPMENT_LOG.md`: decisions, tests, known pitfalls (read section 9 before touching data access).

## Commands

- `npm run dev` — Vite dev server
- `npm run build` — `tsc -b` then `vite build` (the only automated check; no tests or linter)

Env (`.env`, never print or commit): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Never put a service_role key in the frontend.

## Frontend architecture

- No router package: `src/lib/router.tsx` is a tiny hash router (`#/facilities/12`); routes are switched in `src/App.tsx`.
- `src/supabaseClient.ts`: the single shared client.
- `src/auth/AuthContext.tsx`: session + the user's own `app_user` row (role). `ready` is false until both load.
- `src/data/api.ts`: all Supabase queries/mutations. `src/lib/hooks.ts`: `useQuery` (load) and `useAction` (busy/error/success, blocks double submit). `src/lib/errors.ts`: error translation and `requireRows`.
- Pages in `src/pages/`, shared UI in `src/components/`, DB row types and label maps in `src/types.ts`.

## Rules that come from the database (don't violate)

- **RLS makes blocked UPDATE/DELETE succeed with 0 rows.** Every update/delete must `.select()` and pass the result through `requireRows`, otherwise "no permission" shows as success.
- Read facilities via the `facility_details` view. Show other users' name/role only via `public_user_info` (missing author → show "使用者"); only ever read your own row from `app_user`, and only update `name` and `identity_code` there.
- Registration sends `name`, `role`, `identity_code` as `signUp` metadata; a trigger creates `app_user` and the identity sub-tables. Never write those tables from the client. Auth returns a generic error when the identity code is a duplicate, so the message is deliberately vague.
- Comments/repairs: the client passes `user_id = auth.uid()` and RLS verifies it. Only `maintenance` may create repair records; maintenance may change only `facility.status`.
- A restroom is a `facility` + `bathroom` row (body) with stalls as separate `facility` + `bathroom_stall` rows on the same floor. Delete restrooms/stalls by deleting the `facility` row; the DB cascades. Bathroom facility type and floor are not editable in the admin UI.
- Not implemented on purpose (don't add without approval): open/closed or effective status, repair images/Storage, soft delete, account deletion, super_admin or role approval.
- Don't reference old names: profiles, restroom, repair_image, repair_record_images.

## Dev environment

README documents Codespaces setup for Claude Code (personal secret `MYAI168_API_KEY`, not `ANTHROPIC_API_KEY`); `.devcontainer/` is currently deleted in the working tree.
