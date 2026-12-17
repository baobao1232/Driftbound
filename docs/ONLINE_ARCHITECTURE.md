# Driftbound — Technical Direction

## Target architecture

```
Browser / Windows / Android clients
          |
     WebSocket + HTTPS
          |
  Dedicated World Server
   |        |         |
World     Gameplay   Persistence
regions   rules      database
          |
     MySQL-compatible DB
```

The browser Three.js build remains the first client. Windows and Android are packaging targets for the same client/gameplay protocol, not separate game implementations.

## Current repository baseline

- Current app is a single-page HTML/CSS/JavaScript Three.js prototype in `index.html`.
- Assets and UI artwork are stored in `assets/` and `ui/`.
- Local persistence currently uses browser `localStorage` in individual gameplay systems.
- The raft build system currently stores placements locally and attaches rendered structures to the raft scene graph.
- There is no online backend, account system, server authority, world database or multiplayer synchronization yet.
- Existing functionality must be preserved while it is gradually moved behind data/services boundaries.

## Identity model

Use stable string IDs generated independently of rendering objects.

| Entity | Identity | Important relationships |
|---|---|---|
| World | `world_id` | owns regions and persistent world state |
| Player | `player_id` | belongs to account; has inventory and current position |
| Raft | `raft_id` | has owner, world position and structures |
| Structure | `structure_id` | belongs to raft; has definition ID and local transform |
| Item definition | `item_def_id` | immutable catalog key |
| Item instance/stack | `item_instance_id` or stack record | belongs to inventory/container |
| Creature | `creature_id` | belongs to a world region; has server-owned state |
| Resource node | `resource_id` | belongs to a world region; has respawn state |

A Three.js Mesh, Group, Object3D or UUID must never be the durable identity of a gameplay entity.

## Identity implementation status (client foundation)

The browser prototype now creates and persists a local identity envelope in
`driftbound_identity_v1`:

- `world_id`: current local test world.
- `player_id`: local player profile identity.
- `raft_id`: the player's current raft identity.

Persistent gameplay records use IDs independent of Three.js objects:

- Raft structures: `structure_id` (unique instance), `type_id` (catalog definition),
  `owner_id`, `raft_id`, local X/Z and rotation.
- Inventory stacks: `stack_id` (unique stack record), `id` (item catalog key),
  and `count`.
- Floating debris and hostile raft creatures receive runtime `entityId` /
  `entity_id` values; they are not yet restored from a world save.

Legacy build saves (array/v1 and version 2) and inventory saves without stack IDs
are migrated on load. Build migration writes the generated structure IDs back to
the local save so they remain stable on later reloads. Current build save format
is version 3; inventory save format is version 3.

These IDs are client-side prototype identities only. They are not authenticated,
globally collision-proof server IDs, and must never be trusted as proof of
ownership. On online launch, the server must issue/validate account and player
identity, own world/raft IDs, and atomically accept entity creation. Local
identity data must be migrated/linked to server records rather than treated as
authoritative.

## Authority and trust

The client sends intent, not final outcomes. Examples:
- `move_input`, not an unrestricted authoritative position.
- `place_structure`, not a client-created permanent mesh.
- `craft_recipe`, not a client-declared output item.
- `take_item`, not a client-edited inventory count.

The server validates ownership, distance, collision, available ingredients, capacity, cooldowns and game rules before committing state. The server then broadcasts the accepted result.

## World simulation and scale

- Divide the ocean into logical regions/cells.
- Persist entities by region and load active regions on demand.
- Track each client's interest area; send nearby players, rafts, creatures and relevant world changes.
- Keep durable raft structures attached through raft-local transforms, while the server owns the raft's world transform.
- Avoid broadcasting every entity to every player.
- Design for reconnects and server restarts; persistent state must not depend on a player remaining online.

## Persistence boundaries

Keep catalog definitions (items, recipes, structures, creatures) separate from player-owned state and world instances.

Suggested logical records:
- accounts, players, inventories, inventory_items
- rafts, raft_structures, raft_access
- world_regions, world_entities, resource_nodes
- creature_instances
- world_events, transactions, audit_log

The database schema should be introduced only after the existing gameplay data model and IDs are consolidated. Do not create tables for speculative features prematurely.

## Suggested code boundaries

Introduce these boundaries incrementally, without a big-bang rewrite:

- `catalog/`: item, recipe, structure and creature definitions.
- `gameplay/`: pure rules for inventory, crafting, cooking, building and survival.
- `state/`: player, raft and world state plus serialization/versioning.
- `client/three/`: Three.js scene, meshes, animation and rendering.
- `client/ui/`: Vietnamese UI and input presentation.
- `services/`: local-save adapter first, remote API/WebSocket adapter later.
- `server/`: dedicated world server, validation and persistence (future phase).

These are target boundaries, not a requirement to move every current function immediately.

## Networking direction

- HTTPS for authentication and non-real-time requests.
- WebSocket for real-time world events and player/raft state.
- Server snapshots plus incremental updates.
- Sequence numbers/timestamps to reject stale updates.
- Server-side collision and placement validation.
- Client prediction/interpolation for smooth movement.
- Idempotent request IDs for inventory/build transactions to prevent duplicate actions.

## Security and operational requirements

- Never trust client-supplied inventory counts, item prices, crafting results, ownership or collision outcomes.
- Validate all requests and rate-limit high-frequency actions.
- Use secure sessions/tokens; never embed database credentials in the client.
- Back up persistent world data and version serialized records.
- Keep a local development world for offline iteration and a separate shared test world.

## Immediate implementation order

1. Finish and validate the current raft building rules (deck bounds, footprints, collision and stable placement records).
2. Consolidate stable catalog IDs and gameplay state records.
3. Introduce a versioned save/load adapter while keeping local play working.
4. Split pure gameplay rules from Three.js rendering.
5. Add exploration content.
6. Build the dedicated server and database after state boundaries are stable.
