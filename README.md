# Star Catcher

A tiny 2D arcade game that runs in the browser. Catch falling stars, dodge space rocks, and beat the 60-second clock.

## Play

Open `index.html` in a modern browser. No build step, install, or account is needed.

To serve it locally:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## How to play

- **Move:** move the mouse or finger on the play field, or use **A / D** or the **left / right arrow keys**.
- **Catch a star:** +10 points.
- **Dodge a rock:** each hit costs one life. You start with three lives and get a short shield after a hit.
- **Pause:** click the pause button, or press **P** or **Esc**.
- **Sound:** use the speaker button. The game remembers your choice.
- **Round:** 60 seconds. The fall speed rises over time, with a new level every 12 seconds.

Your best score is stored in your browser with `localStorage`.

## Files

- `index.html` — page structure and game overlay
- `style.css` — page layout and responsive styles
- `js/core.js` — game state, sound, layout, HUD, and round flow
- `js/update.js` — spawning, collisions, scoring, and effects
- `js/draw.js` — canvas drawing for the sky, basket, stars, and rocks
- `js/main.js` — input, main loop, and startup
- `favicon.svg` — site icon

## Tech

Plain HTML, CSS, and JavaScript with the Canvas 2D API. No third-party libraries, images, or fonts.

## License

[MIT](LICENSE)
