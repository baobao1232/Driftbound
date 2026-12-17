# Driftbound — Product Roadmap

## Vision

Driftbound is a persistent, shared-ocean survival game. Players begin on small floating rafts, survive by collecting, fishing, crafting and cooking, then explore a large ocean, grow their rafts into mobile bases, meet other players and build a player-driven society.

The target is one persistent world (Dedicated World), not isolated player-hosted sessions. The world must continue to exist when an individual player logs out.

## Product pillars

1. **Survival** — health, hunger, thirst, stamina, food, water and weather.
2. **Building** — modular raft construction, stations, storage, defensive and utility structures.
3. **Exploration** — islands, reefs, shipwrecks, underwater locations and distinct ocean regions.
4. **Living world** — fish, hostile creatures, wildlife, resources, weather and world events.
5. **Multiplayer** — shared world, player encounters, physical interaction, cooperation, trading and optional conflict.
6. **Progression and economy** — skills, discoveries, NPC settlements, quests and player trade.
7. **Cross-platform** — browser prototype first, then Windows and Android clients using the same account and world data.

## Delivery roadmap

### Phase 0 — Stabilize the current prototype
- Preserve the accepted ocean, raft, character and existing gameplay.
- Fix the build foundation: real raft-deck placement bounds, model footprints, collision/overlap validation, reliable rotation and persistence.
- Finish inventory and storage interactions.
- Consolidate item, recipe, station and creature definitions so IDs are stable and data is not duplicated.
- Add repeatable checks and document which features have only passed static checks versus browser playtests.

**Exit condition:** a player can reliably collect, store, craft, cook and build on a raft without overlapping structures or losing locally saved progress.

### Phase 1 — Separate gameplay data from rendering
- Establish stable IDs for world, player, raft, structure, item instance, resource node and creature.
- Separate authoritative gameplay state and rules from Three.js scene objects.
- Add serialization/versioning for player, inventory, raft structures and world objects.
- Replace scattered localStorage writes with a small persistence boundary; retain local save mode while online services are not ready.
- Keep the current UI and visuals working during the refactor.

**Exit condition:** gameplay state can be saved, loaded and tested without relying on Three.js mesh instances.

### Phase 2 — Make the ocean worth exploring
- Add islands and shore interaction.
- Add shipwrecks, reef zones and underwater points of interest.
- Add region-specific resources and creatures.
- Add weather and ocean hazards as gameplay systems.
- Build exploration rewards and progression so travel has a purpose.

**Exit condition:** players have meaningful destinations and reasons to leave their starting raft.

### Phase 3 — Dedicated World backend
- Add account/session authentication and persistent player profiles.
- Add a server-authoritative world simulation and WebSocket real-time transport.
- Persist raft ownership, structure placement, inventory transactions, creature state and world changes.
- Add world regions/interest management so clients receive nearby entities rather than the entire ocean.
- Add reconnect handling, server snapshots, validation, rate limits and backups.

**Exit condition:** two clients can join the same persistent test world and receive consistent server-owned state.

### Phase 4 — Multiplayer interactions
- Synchronize player movement and animation state.
- Implement server-validated player collision and raft collision.
- Synchronize raft transforms and attached structures.
- Support boarding another player's raft, shared access permissions and cooperative interactions.
- Add party/friend features only after the core world synchronization is stable.

**Exit condition:** multiple players can meet, move around, collide, board rafts and see the same world changes.

### Phase 5 — Progression, settlements and economy
- NPC islands, merchants and quest chains.
- Player-to-player trading with server-atomic inventory transfers.
- Skills, discoveries, crafting tiers and reputation.
- World events and large creature encounters.
- Optional conflict systems with clear rules and protection for new players.

### Phase 6 — Release and platform expansion
- Performance and touch-control pass for Android.
- Windows desktop packaging.
- Account-based cross-platform saves.
- Closed tests, telemetry, crash reporting, backups and release pipeline.
- Expand platform support only after the browser/desktop core is stable.

## Working rules

- Do not rewrite the accepted ocean or visual style as part of unrelated systems.
- Keep the game in Vietnamese.
- Preserve existing asset paths and replaceable UI artwork.
- Every persistent entity gets a stable ID; never use a Three.js object reference as its identity.
- The server is authoritative for online inventory, crafting, building, damage, collisions and world persistence.
- Client-side prediction may make controls feel responsive, but the server validates and corrects results.
- Implement in small, testable commits. Do not claim browser/runtime verification unless it was actually performed.
