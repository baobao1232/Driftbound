# Driftbound — Unified Raft Building System

## Design decision

Driftbound has two building workflows. Both share the same placement rules and persistence layer, but they are entered through different inputs because structural raft pieces and usable placed items have different gameplay roles.

## 1. Structural construction — Build menu (B)

Press **B** to open the construction catalog. Structural pieces are selected and placed directly from this catalog; they do not need to exist as inventory items or occupy hotbar slots.

Initial structural categories include:
- Deck/floor tiles and raft expansion pieces.
- Walls and wall variants.
- Stairs and ladders.
- Railings and other structural/decorative raft parts.

Workflow:
1. Press B and choose a structural piece.
2. Enter placement mode and show a 3D ghost at the candidate position.
3. Green ghost means valid placement; red means invalid.
4. Press R to rotate by 90 degrees.
5. Left-click to confirm placement.
6. Right-click or Escape to cancel.

Structural placement must obey raft/deck boundaries, adjacency rules where applicable, footprint occupancy and collision checks.

## 2. Placeable gameplay items — Inventory and Hotbar

Functional stations and placeable objects are normal item instances. They are obtained through crafting, loot, rewards or other gameplay systems, then moved from Inventory to the Hotbar.

Examples:
- Storage chest.
- Cooking station.
- Crafting/workbench station.
- Water purifier and other functional stations.

Workflow:
1. Obtain or craft the placeable item; it is added to Inventory.
2. Move it to a Hotbar slot.
3. Select the slot with its number key.
4. Show the held-item model in the player's hand.
5. Enter placement mode and show a ghost made from the same structure model.
6. Green/red indicates whether the candidate position is valid.
7. Press R to rotate by 90 degrees.
8. Left-click to place. Consume exactly one item only after placement succeeds.
9. Right-click or Escape cancels placement without consuming the item.

The held model and ghost preview should use the same underlying model/asset definition, with presentation transforms allowed for the hand pose and preview.

## 3. Shared placement foundation

Both workflows must use one shared placement service/rule set for:
- Candidate position and grid snapping.
- Model footprint calculation, including rotated footprints.
- Deck bounds and allowed-surface checks.
- Occupancy and overlap prevention.
- Collision/clearance validation.
- Green/red ghost feedback.
- Rotation and confirm/cancel behavior.
- Stable structure instance IDs and raft-local transforms.
- Save/load and migration of placed structure records.

The entry point determines how the build definition is obtained:
- B catalog supplies a structural definition directly.
- Hotbar supplies a placeable item instance linked to a structure definition.

Do not duplicate placement validation or create separate save formats for these two workflows.

## 4. Placement and inventory transaction rules

- A canceled placement never consumes an item.
- An invalid placement cannot be confirmed.
- A successful placeable-item placement consumes exactly one matching item stack count.
- If placement creation or saving fails, do not consume the item.
- Structural catalog placement follows its own future material/cost rules; it is not treated as a hotbar item by default.
- Stable structure instance IDs are distinct from catalog definition IDs.

## 5. Placed object behavior

A placed functional item becomes a persistent structure instance and exposes its own interaction behavior:
- Storage chest opens its storage interface.
- Cooking station exposes cooking and pickup interactions.
- Crafting station exposes crafting interactions.
- Other stations register their own interactions through the same structure-instance system.

Interaction lookup should use the placed instance and its stable ID, not only a global catalog type, so separate placed instances can maintain separate state when required.

## 6. UX and language

- All player-facing labels and prompts remain in Vietnamese.
- Preserve existing movement, inventory, hotbar, interaction and cooking controls except where this design explicitly adds placement behavior.
- B remains the entry point for structural construction; it is not the required route for placing functional inventory items.
- Do not reintroduce the removed Item Editor as part of this system.

## 7. Implementation order

1. Preserve and harden the existing B-based structural placement workflow.
2. Define explicit catalog metadata that distinguishes structural pieces from inventory-placeable items.
3. Connect functional placeable item definitions to inventory and crafting/loot sources.
4. Add held-in-hand model presentation for placeable items.
5. Reuse the shared ghost/validation/rotation/confirm/cancel service for Hotbar placement.
6. Make placement and item consumption atomic from the local gameplay-state perspective.
7. Connect placed structure instances to their own interactions and persisted state.
8. Later, move validation and placement transactions to the authoritative dedicated world server; client-side IDs and checks are not security authority.

## Acceptance checklist

- [ ] B places structural pieces such as floors, walls and stairs without requiring hotbar items.
- [ ] Functional stations are inventory items and can be moved to the Hotbar.
- [ ] Selecting a placeable hotbar item shows it in hand and starts ghost placement.
- [ ] Ghost is green for valid placement and red for invalid placement.
- [ ] R rotates 90 degrees.
- [ ] Left-click places; right-click/Escape cancels.
- [ ] Successful placement consumes one item; cancellation and failed placement consume none.
- [ ] Both workflows share footprint, deck, overlap, collision and persistence rules.
- [ ] Placed functional objects can be interacted with and retain instance-specific state.
- [ ] Existing controls and Vietnamese UI remain intact.
