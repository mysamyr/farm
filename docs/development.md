# Development workflow

## Requirements and setup

- Node.js `>=24`.
- PostgreSQL: start it with `docker compose up -d`, then apply migrations with `npm run db:deploy`. Use
  `npm run db:migrate` to create a migration.

## Commands

- `npm run dev` starts the API and client; use `npm run dev:api` or `npm run dev:client` to start one side.
- `npm run build` builds shared packages, games, server, and client in dependency order.
- Quality checks: `npm run typecheck`, `npm run lint`, and `npm test`.

## Tests and local routing

- Keep each test beside its source with the same basename, for example `engine.ts` and `engine.test.ts`.
- Shared fakes and fixtures live in `test/` and `apps/*/src/test/`.
- `it.fails` marks a known bug; change it to `it` when fixing that bug.
- The client dev server proxies `/api` and `/socket.io` to `http://localhost:3000`.
