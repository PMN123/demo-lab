# Project demos

**[Open the gallery](https://pmn123.github.io/demo-lab/)** · [Try FlightFlow](https://pmn123.github.io/demo-lab/flightflow/) · [Play Moonwake](https://pmn123.github.io/demo-lab/moonwake/)

Pick a card to open a project. Filter by category, search for a topic, or use **Surprise me** to choose from the visible results. Every card links to the corresponding source repository.

## Browser editions

The gallery serves 23 static builds from `docs/` and links directly to seven existing project sites. No sign-in, API key or development server is required to visit. The previews show real browser views.

| Project | What runs here |
| --- | --- |
| FlightFlow, Lastlight, Pierline | Synthetic route comparisons and dispatch scenarios. Lastlight uses the original solver with two saved schedules. There are no live fares, providers, phone calls or transactions. |
| Sightline | Top view of the synthetic rooms, visibility calculations and equipment controls. The desktop app also includes a 3D seat view. |
| Trapdoor | A JavaScript version of the overtime rule lab with ten synthetic controls. It models hypothetical rules for software testing only. |
| Foldnote, Blinkpress | Illustrations, measurement comparisons and tap controls. No photo uploads, camera or live try-on. |
| Slide Notes Check, Interview Reader | Pasted text checks and a synthetic worked example. Use the source projects to check PowerPoint structure or generate other editions. |
| Encore, Relay | Standalone seating and role assignment solvers. |
| Afterlight, Unit Audit, Tide | Interactive replays of saved experiments. The source repos contain the programs to regenerate the results. |
| Cuecheck, Pitch Clock | A local caption editor with an illustrated preview and a presentation timer with editable prompts. |

The gallery contains no tracking scripts. Edits, imports and downloads in the demos are local to the browser. Use fictional inputs when exploring. Source repositories describe each project's assumptions, dependencies and limits.

## Verify a checkout

```sh
python3 -B render.py
node --test tests/sightline/geometry.cjs tests/trapdoor/overtime.cjs
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/browser.cjs
node tests/browser.cjs --live
```

Use Python 3.10 or later and Node.js 22. The renderer updates the static card links from [projects.json](projects.json). The first browser run serves the nested gallery on loopback. Both browser runs access the seven existing public sites. The second checks the deployed gallery. For just the local port checks run `node tests/sightline/browser.cjs` and `node tests/trapdoor/browser.cjs`.

## Credits

PMN123's projects and their individual source links are listed in the gallery. OpenAI Codex assisted with implementation, ports, testing and documentation. License terms remain specific to individual works. See the original [Foldnote](docs/foldnote/LICENSE), [Pierline](docs/pierline/LICENSE) and [Liftline](docs/liftline/LICENSE) notices, [Tide license](docs/tide/LICENSE), [Moonwake notices](docs/moonwake/NOTICES.md) and [ws notice](docs/pierline/vendor/ws/LICENSE). The standalone bundles also carry their dependency notices.
