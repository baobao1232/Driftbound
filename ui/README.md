# Driftbound UI Artwork Pack

Replaceable PNG artwork for the current in-game interface. The UI layout and behavior remain in game code; replace artwork while keeping each filename to reskin.

## Folder map
- `assets/hud-panel.png`: top HUD frame behind logo/day
- `assets/stats-panel.png`: survival status frame
- `assets/bar-track.png`, `bar-health.png`, `bar-hunger.png`, `bar-thirst.png`: survival meters
- `assets/hotbar-panel.png`: bottom hotbar frame
- `assets/slot.png`, `slot-active.png`, `slot-empty.png`: hotbar slot states
- `assets/help-panel.png`: controls hint frame
- `assets/toast-panel.png`: notifications
- `assets/charge-panel.png`: hold-to-charge frame
- `assets/action-button.png`, `action-button-active.png`: interact/climb button
- `assets/overlay-dim.png`: modal backdrop
- `assets/icons/*.png`: day, survival and hotbar icons
- `inventory/assets/*.png`: inventory window, tabs, slots, detail panel, close button
- `inventory/assets/icons/*.png`: inventory item icons

## Artwork guidelines
- Use PNG with transparency where appropriate.
- Keep exact filenames and relative folders.
- Frame samples are 64x64 and scaled by CSS. Preserve corner details near edges.
- Icons are 64x64. Center the subject and leave transparent padding.
- You can redraw all art without changing gameplay or UI logic.

## Scope
This pack covers all interface elements currently present in the prototype: HUD, day display, survival meters, hotbar, controls hint, toast notifications, charge meter, interact button and inventory modal. Dedicated title, pause and settings screens do not exist in the current prototype yet.
