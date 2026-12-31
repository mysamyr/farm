# Development workflow

## Requirements and setup

- Node.js `>=24`.
- PostgreSQL: start it with `docker compose up -d`, then apply migrations with `npm run db:deploy`. Use
  `npm run db:migrate` to create a migration.
- The initial migration includes the account `language` and `theme` columns for fresh databases. The existing
  development database was updated in place by adding only these two columns; the initial migration was not
  replayed against it.

## Commands

- `npm run dev` starts the API and client; use `npm run dev:api` or `npm run dev:client` to start one side.
- `npm run build` builds shared packages, games, server, and client in dependency order.
- Quality checks: `npm run typecheck`, `npm run lint`, and `npm test`.
- Husky's pre-commit hook runs `lint-staged`, `npm run typecheck`, and `npm test` in that order.

## Tests and local routing

- Keep each test beside its source with the same basename, for example `engine.ts` and `engine.test.ts`.
- Shared fakes and fixtures live in `test/` and `apps/*/src/test/`.
- Server tests replace Prisma with `apps/server/src/test/fake-db.ts`, where every game is enabled unless a test calls
  `setGameEnabled`. Harness `request` calls are async because room handlers check game availability first.
- `it.fails` marks a known bug; change it to `it` when fixing that bug.
- The client dev server proxies `/api` and `/socket.io` to `http://localhost:3000`.
