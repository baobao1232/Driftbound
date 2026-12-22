# Driftbound server

## Local development

1. Start MySQL from XAMPP and create/select the `driftbound` database.
2. Apply migrations in order:
   - `database/migrations/001_identity.sql`
   - `database/migrations/002_refresh_sessions.sql`
   - `database/migrations/003_multiplayer_world.sql`
   - `database/migrations/004_player_rafts.sql`
   - `database/migrations/005_player_game_data.sql`
3. Copy `.env.example` to `.env` and set a private `JWT_SECRET` (at least 32 characters), database credentials, and `CORS_ORIGIN`.
4. Install and run:

```bash
npm install
npm run typecheck
npm run dev
```

The API listens on port 3000 by default. The authenticated realtime WebSocket endpoint is `/ws`.

## Shared ocean and individual rafts

All authenticated players join the single `driftbound-public-1` ocean. First-time players receive a server-selected spawn point at least 12,000 world units from existing spawn points. The spawn, raft position, player position, and raft structure snapshot are stored in MySQL in `player_world_state`, keyed by player ID. Rejoining restores that player's own raft and progress location.

Realtime presence is proximity-based: clients only receive other players and their rafts when the rafts are within 650 world units. Each player moves and builds on their own raft. Position updates are persisted periodically and on disconnect; raft structure snapshots are persisted when a build is placed.

The authenticated WebSocket endpoint is `/ws`. Clients authenticate with the same short-lived access token used by `/api/auth/me`. The server owns spawn selection and world-state persistence; clients do not choose their own world or spawn coordinates.

Per-player gameplay saves are stored in `player_game_data`, keyed by `player_id`. The saved JSON currently includes inventory slots, hotbar selection, hunger/thirst/health, storage chest contents, cooking-station progress, and water-purifier progress. Player position and raft structures remain in `player_world_state`. Online clients do not import legacy offline inventory, storage, station, spawn, or raft-build data from localStorage; a newly registered player starts with a clean starter inventory. The local development server is not publicly reachable; production still needs a public HTTPS/WSS host, production CORS origin, and a remotely reachable MySQL instance.
