# Game Hub project

Multiplayer games require a registered account; single-player games are open to
everyone.

## Local development

Requires Node 24+ and Docker (PostgreSQL and the Mailpit inbox).

```sh
npm install
cp .env.example .env
docker compose up -d
npm run db:deploy
npm run dev
```

Open <http://localhost:5173>. Verification and password reset emails arrive in
Mailpit at <http://localhost:8025>.

## Production

- Set every variable from `.env.example`; the server refuses to start without the
  required ones. `APP_URL` must be the public HTTPS origin.
- Set `TRUST_PROXY` to the number of reverse proxies in front of the server.
- Apply migrations before starting the server: run the image built with
  `docker build --target migrate`, or `npm run db:deploy`.
- Google sign-in is optional. Register
  `<APP_URL>/api/auth/oauth/google/callback` as the redirect URI.

## TODO

- [x] add auth
  - [ ] move statistics collection to api
- [ ] game-specific statistics
- [ ] generate README.md
- [ ] ? Single player games
- [ ] ARENA. Add tournament mode for 4 players where they can select team. team that defeated all players from opposite team wins, player cannot attack allies. 2 players are winners, 2 loose.
- [ ] in-game routing.
