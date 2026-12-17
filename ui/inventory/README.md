# Driftbound Inventory Skin

Inventory is split into independent replaceable image assets. Keep the filenames and replace the SVG/PNG files with your own art; no gameplay code changes are needed.

## Components
- `panel.svg`: main inventory window frame (9-slice).
- `slot.svg`, `slot-selected.svg`: item slot states (9-slice).
- `tab.svg`, `tab-active.svg`: category tab states (9-slice).
- `detail-panel.svg`: selected-item information panel (9-slice).
- `close.svg`: close button background.
- `icons/*.svg`: individual item icons. Replace each icon independently.

## Nine-slice / 9-patch
The frame assets are authored on a 48x48 canvas. The CSS uses `border-image-slice: 16 fill` so corners stay intact while the center stretches. Keep important corner decoration inside the outer 16px. For raster art, use PNG with transparent background and keep the same filenames (update the CSS URL extension once if switching from SVG).

## Replace art
Overwrite an asset with the same path/name, then refresh the game. UI layout, inventory data, item counts and interactions are separate from these images.
