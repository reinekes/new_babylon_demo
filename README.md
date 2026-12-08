# New Babylon: Names of the Gods

New Babylon is a single-player 3D city-building strategy game set in a fictional valley inspired by third-millennium BCE southern Sumer. You begin as a nameless god. Your power grows with the people's faith, and the people give you a name that reflects how you have treated them. In turn, your choices shape how the city grows and how its residents face hardship.

**[Play New Babylon in your browser](https://reinekes.github.io/new_babylon_demo/)**

English is the default language. You can switch to Russian in **Menu → Settings and camera → Language**. The game runs without an account.

## A living city

- **People and families.** Residents have homes, jobs, routines, and personal needs. Families raise children, share meals, and hold funerals. Health, hunger, mood, and faith affect daily life.
- **Work and supply.** Workers physically carry food, water, raw materials, and finished goods. Construction begins once materials reach the site. Roads, bridges, warehouses, and carriers determine which parts of the city can support each other.
- **Seasons and trade.** Harvests follow the agricultural calendar. Floods can disrupt routes, and levees and drainage help protect settlements. Caravans bring goods to markets, where purchases and sales rely on local deliveries.
- **Faith and legacy.** Inspire residents to take up callings, discover miracles, and see how your actions shape the name the city gives you. Build the Great Ziggurat and reach the population goal in year ten or later to complete the main objective. You can keep playing afterward.

The setting draws on historical sources while adapting everyday life and the calendar for play. The in-game encyclopedia explains the sources and the liberties taken for the game. [Historical notes on the Sumerian calendar](docs/SUMERIAN_CALENDAR_2026-11-04.md)

## Browser performance

The project aims to keep large cities responsive in the browser while people, cargo, and production continue to move. The WebGL renderer uses Babylon.js, and large 3D cities can run the simulation in a Web Worker. A 2D Canvas mode is available through the settings or at [Play in 2D](https://reinekes.github.io/new_babylon_demo/?view=2d).

In a documented Chrome run on an Apple M2, a saved city of 1,004 residents and 520 buildings averaged **31.22 FPS while orbiting the camera at 4×**. The report includes the test setup, comparison runs, raw frame timings, and screenshots. [Camera and simulation benchmark](roadmap/reports/2026-12-04-camera-orbit.md)

## Controls and saves

- Select a building and click a tile to place it. Click an existing building or resident to inspect it.
- Use the arrow keys to select a tile, Enter to place or inspect, and Escape to cancel. Keys 1–9 select buildings.
- Press Space to pause or resume. Use the speed buttons to change the pace. **Next season** advances the calendar while the city's economy continues to run.
- Use the wheel to zoom and the camera controls to orbit, tilt, or return to the city view.

The game autosaves locally and opens a restored city paused. Saves retain residents, current work, construction progress, and carried goods. In **Saves**, you can create a named snapshot, export a city to JSON, or import one on another device. Browser storage is separate for each site address, including localhost and GitHub Pages.

## Run locally

With Node.js and Python 3 installed, run:

```sh
npm start
```

Open [http://127.0.0.1:8080](http://127.0.0.1:8080). You can also run `python3 -m http.server 8080 --bind 127.0.0.1` from the repository root. Serve the project over HTTP so the browser can load its JavaScript modules.

## Development

```sh
npm ci
npm test
```

- `engine.js` and `definitions.js` define game rules and save data.
- `workforce.js`, `construction.js`, and `trading.js` handle work, building, and deliveries.
- `game3d/` and `renderer.js` implement the 3D and 2D views.
- `app.js` and the `ui-*.js` modules provide game controls and screens.
- Run `npm run build:worker` after changing simulation code that the worker uses.

GitHub Pages publishes the root of `main`. The `.nojekyll` file lets Pages serve the game as static assets. See the [project rules](AGENTS.md), [design notes and change log](GAME_DESIGN.md), and [version history](docs/versions/).

Explore the [3D building studio](scripts/sumer-building-studio.html) or browse the [model index](docs/MODEL_INDEX.md).
