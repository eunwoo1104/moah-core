# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

MoAh — a self-hosted media manager. Next.js 16 (App Router) + React 19, Tailwind CSS v4, Knex on MariaDB/MySQL (`mysql2`). Node version is pinned in `.nvmrc` (26); package manager is Yarn.

## Commands

- `yarn dev` — dev server
- `yarn build` / `yarn start` — production build / serve
- `yarn lint` — ESLint (this is what CI runs in `.github/workflows/style.yml` on every push/PR)
- `yarn format` — Prettier (includes import sorting)

There is no test suite.

## Setup

- Database schema lives in `database/schema.sql` (creates the `moah_core` DB); apply it manually — there are no Knex migrations.
- `.env` needs: `MARIADB_HOST`, `MARIADB_PORT`, `MARIADB_USER`, `MARIADB_PASSWORD`, `MARIADB_DATABASE`, `JWT_ALGORITHM`, `JWT_SECRET`.

## Code conventions (enforced by lint/format)

- Type-only imports must use `import type` (`@typescript-eslint/consistent-type-imports` is an error).
- Imports are ordered by `@trivago/prettier-plugin-sort-imports`: builtins → third-party → `@/app` → `@/components` → `@/utils` → relative, separated by blank lines. Run `yarn format` rather than ordering by hand.
- Use the `@/` path alias (maps to `src/`) for non-relative imports.

## Architecture

All application code lives under `src/` (`src/app`, `src/components`, `src/utils`, `src/proxy.ts`); config files, `public/` and `database/` stay at the repo root. Source paths below are relative to `src/`.

### Database access
`utils/database.ts` (server-only) exposes `database.<table>()` accessors returning typed Knex query builders (`database.user()`, `.session()`, `.node()`, `.media()`, `.tag()`). Row types (`*Table`) and enums/bitflags (`UserFlags`, `NodeTypes`, `MediaTypes`, `TagFlags`) are in `utils/types.ts` and must be kept in sync with `database/schema.sql` by hand. `knex` is listed in `serverExternalPackages` in `next.config.ts`.

### Auth / session flow
- **Passwords are hashed twice**: the client SHA-256 hashes the plaintext (`utils/encryption/sha256.ts`) before sending, and the server argon2-hashes that 64-char hex digest (`utils/encryption/argon2.ts`). Server-side Yup schemas therefore require `password` of length 64.
- `createNewSession` (`utils/actions.ts`) issues two JWTs via `jose` (`utils/jwt.ts`): `accessToken` (5m) and `refreshToken` (7d), both httpOnly cookies. The `session` table stores the SHA-256 of the refresh token plus a SHA-256 of a device identifier derived from the User-Agent (`utils/request.ts`).
- `proxy.ts` (Next 16's replacement for `middleware.ts`) runs on page requests that carry a `refreshToken` cookie (excludes `/api`, static assets, `/user/register`). It verifies the access token, or rotates the session via the refresh token (rejecting it if the device identifier differs), then injects the user id as the `MoAh-Session-User` request header. It strips any incoming copy of that header first.
- Downstream code reads the current user from the `MoAh-Session-User` header, not from cookies (see `getCurrentUser` in `utils/actions.ts`). Note that `/api` routes are excluded from the proxy matcher, so they don't receive this header.

### Server entry points
Two styles coexist:
- **Route handlers** under `app/api/v1/...` return JSON via `buildResponse(status, code, { msg, content })` from `utils/response.ts`.
- **Server actions** (`"use server"`, e.g. `utils/actions.ts`, `app/user/register/action.ts`) return a plain `MoahResponse<T>` object.

Both use the shared `codes` string constants (`OK`, `VALIDATION_ERROR`, `SESSION_INVALID`, …) and validate input with Yup schemas from `utils/validation.ts`. Each form has a paired schema: `client*Schema` for react-hook-form on the client (plaintext password, confirm field), and a server schema for the hashed payload.

### Client state & UI
- `app/layout.tsx` wraps everything in `SessionProvider` (fetches the current user via the `getCurrentUser` server action) and `GlobalMessageProvider`; contexts are defined in `utils/contexts.ts`.
- Dark mode is class-based (`@custom-variant dark` in `app/globals.css`), initialized by an inline `beforeInteractive` script in the layout from `localStorage.theme` (`light`/`dark`/`system`).
- Icons are centralized in `utils/icons.tsx` (`icons.<name>`); reusable form controls are in `components/form/` (`Input`, `Label`, `Select`).
- `app/ui-test/` is a scratch page for trying out components.
