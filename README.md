# Driftbound

Voxel top-down ocean survival prototype built with HTML, CSS, JavaScript and Three.js.

## Run

1. Install Node.js LTS.
2. Double-click RUN.bat.
3. Open http://localhost:8080.

## Controls
- WASD / Arrow keys: move
- E: collect nearby floating debris
- Space: cast hook and pull nearby debris
- Mouse wheel: zoom camera

## Included
- Angled top-down 3D camera
- Blocky voxel survivor character
- Voxel wooden raft
- Floating driftwood, plastic bottles, barrels and cargo crates
- Basic collection inventory and survival HUD

Three.js loads from jsDelivr, so an internet connection is required. This is an early prototype for future expansion.
## Custom survivor model

The prototype now loads the supplied character from `assets/character.glb`.
Copy your `ocean_survivor.glb` file into the repository's `assets` folder using that exact filename.

The model was inspected and contains a skinned mesh plus these animation clips:
`Idle`, `Walk`, `Run`, `Swim`, `Swim_Idle`, `Jump`, `Fall`, `Fishing`, `Hook_Throw`, `Hook_Pull`, `Harvest`, `Chop`, `Attack`.

The prototype currently switches `Idle`, `Walk`, and `Run`, and triggers `Hook_Throw` when casting. Other clips are reserved for later gameplay phases.

If the GLB is absent, the old placeholder survivor is shown instead.


## Phase 1 — Character controller and equipment rules

### Controls
- WASD / Arrow keys: move relative to the camera view (W moves toward the top of the screen, S toward the bottom, A left, D right).
- Shift: run.
- Space: jump while on the raft; perform a short swim stroke while in the water.
- 1: equip hook.
- 2: equip axe.
- 3: equip fishing rod.
- F: use the currently equipped tool.
- E: interact; collect nearby debris with the hook, or climb back onto the raft while swimming.
- Mouse wheel: zoom.

### Character states
- On raft: Idle, Walk, Run, Jump.
- In water: Swim, Swim_Idle.
- Walking beyond the raft edge detaches the survivor from the raft and enters swimming state.
- The raft keeps drifting independently while the survivor swims.
- Press E near the raft to climb aboard.
- The camera follows the survivor in both states.

### Equipment is mandatory
- Hook: required to pull floating debris. Underwater item targeting and retrieval are a later hook-system milestone.
- Axe: required for chopping trees and wood. Tree targets, chopping progress, durability and resource drops are implemented with the harvesting/world-resource phase, not this controller phase.
- Fishing rod: required for fishing. Fish targets, bite timing, reeling and fish inventory are implemented in the fishing phase.
- Pressing F with an axe or rod does not create resources without a valid target.

### Phase 1 acceptance checklist
- [x] Camera-relative movement vectors are used so controls map consistently to screen directions.
- [x] Walk/run speed states.
- [x] Jump while on the raft.
- [x] Leave the raft and enter swimming state.
- [x] Swim independently of raft movement.
- [x] Climb back aboard with E when close enough.
- [x] Hook, axe and rod equipment slots and number-key selection.
- [x] Tool-use requests are gated by the equipped tool.
- [ ] Browser playtest and GLB facing-direction verification.
- [ ] Collision against raft modules and future world objects.
- [ ] Full tool actions (chopping, fishing and underwater retrieval) in their dedicated gameplay phases.

This phase is committed as a prototype implementation. Browser runtime and uploaded-model orientation have not yet been verified.


## Phase 1 refinement — character, collision and ocean

- The character loader now uses the actual repository asset path: `assets/character.glb`.
- Floating debris is registered as a solid collision target. The survivor's movement is resolved separately on the X and Z axes so the character cannot simply walk through those objects.
- The old visible debug grid has been removed from the ocean.
- Water now uses a smooth physical material with clearer turquoise color, stronger surface reflections and layered low-amplitude wave motion. A darker deep-water layer gives the sea more depth.
- The raft remains the walkable platform. Crossing its outer edge transitions the survivor into swimming; this is intentional, not a collision failure.
- Collision is currently implemented for floating debris. Additional world props, raft furniture and building modules must register their own solid colliders when those systems are added.

Runtime/browser visual verification is still required. The GitHub repository contains `assets/character.glb`; the model's facing direction and animation appearance have not been visually validated in a browser session.
