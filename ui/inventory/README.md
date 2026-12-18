# Driftbound Inventory PNG Skin

All inventory artwork is stored in `ui/inventory/assets/`. Replace the PNG files in place and keep the same filenames; no inventory JavaScript changes are needed.

## PNG files and where they appear

| File | Used for | Suggested canvas |
|---|---|---:|
| `panel.png` | Main inventory window frame | 760 × 600 |
| `character_frame.png` | Left character/equipment panel background | 176 × 500 |
| `slot.png` | Backpack item slot | 56 × 56 |
| `slot_selected.png` | Hovered/selected item slot | 56 × 56 |
| `equipment_slot.png` | Equipment slot background | 80 × 56 |
| `tab.png` | Inactive category tab | 120 × 36 |
| `tab_active.png` | Active category tab | 120 × 36 |
| `close.png` | Close button | 34 × 34 |
| `survival_panel.png` | HP / Food / Thirst strip background | 360 × 54 |
| `tooltip.png` | Item hover tooltip background | 270 × 110 |
| `pagination.png` | Page controls background/buttons | 180 × 36 |
| `detail_panel.png` | Legacy detail panel skin (kept for compatibility) | 270 × 300 |

## Important drawing notes

- PNGs with transparent areas should be exported as RGBA.
- Keep borders/corners inside the image; CSS stretches the artwork to fit its UI area.
- The item icons, item names, stack counts, HP/Food/Thirst bars and player camera are rendered dynamically above the PNGs. Do not draw those into the background images.
- `character_frame.png`, `equipment_slot.png`, `survival_panel.png`, `tooltip.png`, and `pagination.png` currently start as copies of the existing matching skin so you can redesign them independently.
- Keep the filenames and folder paths unchanged when replacing art.
