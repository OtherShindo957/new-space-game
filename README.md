# New Space Game

A TypeScript / Canvas 2D remake of INKBOX's Space Game for x64. The original tilemap and pixel sprites are decoded from the supplied assembly assets. Flight, collisions, waves, scoring, sound and boss logic have been rewritten for the browser. The scenery is decorative. This edition uses continuous altitude and automatic fire.

## Fly

Launch for a three-sector flight or use Boss practice. Use A/D or left/right to strafe and W/S or up/down to change altitude. On touchscreens drag horizontally and vertically. P or Escape pauses. Use the arrows in the hangar to switch between six cosmetic ship colors. Skin and campaign record are saved locally.

Match enemy altitude and line up your firing path. Fly low to collect fuel or shoot the marked tanks. Each hit or empty tank costs one of three lives. Against the Warden, follow its lane and altitude, dodge the aimed bursts and strafe out of the red warning before the beam fires. The Warden adds spread fire at 40 HP and barrages at 20 HP.

## Build and host

Use Node 22.12+ or 24. Run `npm ci`, then `npm run dev`. Run `npm run build` to type-check and regenerate docs. Test with `npm run preview`.

- GitHub Pages: deploy main, /docs. Commit regenerated docs with source changes.
- Bunny.net or another static host: upload the contents of docs, including assets, to the desired directory. Serve index.html as the default document. No server code, API keys or external asset requests are required.

## Source and license

GPL-3.0, see LICENSE. Adapted from the supplied spacegamex64-main archive, credited to INKBOX in space.s. Converted art is included in src/art.ts. To regenerate it from the original graphics folder, install Pillow and run `python convert.py path/to/graphics`. No Python installation is needed for regular builds.
