# New Space Game

A TypeScript / Canvas 2D remake of INKBOX's Space Game for x64. The original tilemap and pixel sprites are decoded from the supplied assembly assets. Flight, collisions, waves, scoring, sound and boss logic have been rewritten for the browser. The scenery is decorative. This edition uses continuous altitude and automatic fire.

## Fly

[Play on GitHub Pages](https://othershindo957.github.io/new-space-game/)

Select a flight or jump straight to its final encounter with Boss practice. Practice does not award credits, achievements or high scores.

| Route | Midpoint | Boss | Hazards |
| --- | --- | --- | --- |
| Orbital Run | Scout | Warden | Turrets, fuel management and a marked beam lane |
| Ion Rift | Siren | Manta | Paired fighters and fan volleys |
| Asteroid Belt | Drill | Crusher | Breakable rocks and a charging boss |
| Frozen Orbit | Shard | Frost | Ice crystals slow your ship, Frost fires alternating spreads |

Use A/D or left/right to strafe and W/S or up/down to change altitude. Drag to steer on touchscreens. Press P or Escape to pause. Turn off auto-fire in Settings to shoot by holding Space, J or FIRE. Classic disables light halos, trails, particles and layered skies. Enhanced enables them. Switch widescreen independently to choose 16:9 or 4:3.

Match the altitude and lane of enemies and fly through pickups. R grants nine seconds of rapid fire, B blocks one hit and F refills fuel. Normal waves stop five seconds before encounters. Each boss loses a part at two-thirds and one-third health, slows down, and deals 50, 30 and then 15 shield damage. A lost life triggers a spin, explosion and protected re-entry.

## Ship lab

Earn one credit for a regular enemy, four for a miniboss, ten for a boss and three per achievement. Spend credits along three branches. Capacitor leads to Twin pulse, Plating leads to Reserve hull, and Economy leads to Magnet. Reserve hull applies on the next launch. Settings, skins, achievements, installed upgrades and credits persist locally in the same browser.

## Engine

The fixed-step simulation, input and audio are in src/main.ts. The renderer consumes a snapshot in src/render.ts. Effects, encounter patterns and progression live in src/effects.ts, src/encounters.ts and src/progression.ts respectively.

## Build and host

Use Node 22.12+ or 24. Run `npm ci`, then `npm run dev`. Run `npm run build` to type-check and regenerate docs. Test with `npm run preview`.

- GitHub Pages: deploy main, /docs. Commit regenerated docs with source changes.
- Bunny.net or another static host: upload the contents of docs, including assets, to the desired directory. Serve index.html as the default document. No server code, API keys or external asset requests are required.

## Source and license

GPL-3.0, see LICENSE. Adapted from the supplied spacegamex64-main archive, credited to INKBOX in space.s. Converted art is included in src/art.ts. To regenerate it from the original graphics folder, install Pillow and run `python convert.py path/to/graphics`. No Python installation is needed for regular builds.
