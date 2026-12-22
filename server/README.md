# Driftbound server

## Local development

1. Start MySQL from XAMPP and create/select the `driftbound` database.
2. Apply migrations in order:
   - `database/migrations/001_identity.sql`
   - `database/migrations/002_refresh_sessions.sql`
   - `database/migrations/003_multiplayer_world.sql`
3. Copy `.env.example` to `.env` and set a private `JWT_SECRET` (at least 32 characters), database credentials, and `CORS_ORIGIN`.
4. Install and run:

```bash
npm install
npm run typecheck
npm run dev
```

The API listens on port 3000 by default. The authenticated realtime WebSocket endpoint is `/ws`.

## Multiplayer protocol (current MVP)

The browser authenticates the WebSocket with the same short-lived access token used by `/api/auth/me`:

```json
{"type":"auth","token":"ACCESS_TOKEN","worldId":"driftbound-public-1"}
```

The server verifies the JWT and active refresh session against MySQL. After `welcome`, clients send `player:update` messages containing finite world-space `x`, `y`, `z`, and `yaw` values. The server broadcasts `player:join`, `player:update`, and `player:leave` events to other clients in the same world.

This is the first realtime multiplayer slice: authenticated player presence and movement replication. Shared raft construction, loot/inventory, survival state, and durable world snapshots are not yet synchronized. Do not expose the local development server directly to the public internet; production deployment needs a public HTTPS/WSS host, production CORS origin, and a remotely reachable MySQL instance.
