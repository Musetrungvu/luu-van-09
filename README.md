# LƯU VÂN 09: The Last Skyway

A Three.js flight game about a light transport aircraft. After the storm, the beacons went dark and the small airports were cut off. Fly the rings, wake the beacons, bring her home.

**Play it here:** https://musetrungvu.github.io/luu-van-09/

## The story

LV-09 is a small civilian transport, not a fighter. No guns, no missiles. Your job is to thread the navigation rings, restore the beacons and land on the runway at the end of each mission. Five missions across a limestone valley with a winding river, terraced fields and small villages.

## How to play

Open the link above, or run it locally from this repo (it needs a local server because it uses ES modules):

```bash
cd game
python3 -m http.server 8080
```

Then open http://127.0.0.1:8080/ in Chrome.

### Controls

- **Mouse drag** - orbit the chase camera (camera only, never steers the plane)
- **W / S** - pitch down / up, **A / D** - bank left / right
- **Arrow keys** - pitch and yaw
- **Shift / Ctrl** - throttle up / down
- **Space** - airbrake
- **C** - camera mode, **R** - restart, **Esc** - pause

## Made by a human and an AI

This game was designed and art-directed by Vũ, and built together with Muse, the AI agent by Meta, in November 2026. It was entered in the make.fun best-flight-game bounty (final round, v12). The commit history is the real build history: twelve versions, from a rough prototype to the final visual polish.

- Game design, art direction and playtesting: Vũ
- Code, 3D world, flight model, HUD and audio: Muse

## Tech

- Three.js (bundled, no network needed), plain JavaScript ES modules
- Procedural world: limestone valley, river, villages, runway, instanced trees
- Procedural Web Audio: engine, wind, ring chimes, warnings
- Baloo 2 font bundled for offline use
- No build step, no backend, runs fully offline from static files

## Screenshots

![Cover](screenshots/1-cover.jpg)
![Rings](screenshots/2-rings.jpg)
![Runway](screenshots/3-runway.jpg)
![Cockpit](screenshots/4-cockpit.jpg)

## License

MIT. See [LICENSE](LICENSE).
