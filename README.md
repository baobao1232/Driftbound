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

The prototype now loads the supplied character from `assets/ocean_survivor.glb`.
Copy your `ocean_survivor.glb` file into the repository's `assets` folder using that exact filename.

The model was inspected and contains a skinned mesh plus these animation clips:
`Idle`, `Walk`, `Run`, `Swim`, `Swim_Idle`, `Jump`, `Fall`, `Fishing`, `Hook_Throw`, `Hook_Pull`, `Harvest`, `Chop`, `Attack`.

The prototype currently switches `Idle`, `Walk`, and `Run`, and triggers `Hook_Throw` when casting. Other clips are reserved for later gameplay phases.

If the GLB is absent, the old placeholder survivor is shown instead.
