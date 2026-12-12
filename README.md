# New Space Game

A TypeScript / Canvas 2D remake of INKBOX's Space Game for x64. The original tilemap and pixel sprites are decoded from the supplied assembly assets. Flight, collisions, waves, scoring, sound and boss logic have been rewritten for the browser. The scenery is decorative. This edition uses continuous altitude and automatic fire.

## Fly

[Play on GitHub Pages](https://othershindo957.github.io/new-space-game/)

Select Orbital Run or Ion Rift and launch, or practice the selected boss directly. Use A/D or left/right to strafe and W/S or up/down to change altitude. On touchscreens drag to steer. P or Escape pauses. Settings pauses flight while open. Disable auto-fire to shoot by holding Space, J or FIRE. Settings, skin and best score persist locally.

Orbital Run features platforms separated by open space. Fly low to collect or shoot fuel tanks. Ion Rift sends paired fighters through a series of plasma rings. Both levels stop spawning waves five seconds before the boss. During normal flight, collisions, enemy hits and fuel depletion each cost one life.

Match the boss lane and altitude. Strafe out of the Warden's beam warning. Manta alternates spread volleys and aimed shots. Each boss slows to 70% and then 43% speed at two-thirds and one-third health. Hits deal 50, 30 and 15 shield damage respectively. Losing all 100 shield points costs one life and restores the shield.

## Build and host

Use Node 22.12+ or 24. Run `npm ci`, then `npm run dev`. Run `npm run build` to type-check and regenerate docs. Test with `npm run preview`.

- GitHub Pages: deploy main, /docs. Commit regenerated docs with source changes.
- Bunny.net or another static host: upload the contents of docs, including assets, to the desired directory. Serve index.html as the default document. No server code, API keys or external asset requests are required.

## Source and license

GPL-3.0, see LICENSE. Adapted from the supplied spacegamex64-main archive, credited to INKBOX in space.s. Converted art is included in src/art.ts. To regenerate it from the original graphics folder, install Pillow and run `python convert.py path/to/graphics`. No Python installation is needed for regular builds.
