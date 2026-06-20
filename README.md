# Experiment No. 05 // The Route to Chaos

> One equation predicts both a population of rabbits and the weather. Drag r and watch math break.

The logistic map is a one-line population model that behaves like a trapdoor. At low growth rates, rabbits settle into a stable rhythm. Increase `r`, and that rhythm doubles, doubles again, and then collapses into chaos.

---

## Core Concept

A population can look predictable until it is not. The map starts with a number between `0` and `1`, then feeds the result back into itself:

$$x_{n+1} = r \cdot x_n(1 - x_n)$$

`x` is the normalized rabbit population. `r` is the growth pressure. Drag `r` and the diagram shows exactly where order stops holding.

---

## Mathematics

Below `r ≈ 3.57`, the population eventually repeats. First it alternates between two values, then four, then eight, then sixteen. The gaps between those bifurcations shrink by the Feigenbaum constant:

$$\delta \approx 4.669201609102990$$

The experiment measures that number from the visible cascade instead of treating it as a slogan. Zoom into the cascade and the gap ratios pile up against δ.

---

## Key Interactive Features

- **Bifurcation Diagram**: A canvas sweep of the logistic map across `r`, with transients discarded and the long-run population plotted as black points.
- **Live Rabbit Population Trace**: A time-series canvas that follows the current slider value, showing the moment the orbit stops repeating.
- **Measured Feigenbaum Chip**: A continued-fraction / δ panel that derives convergence from bifurcation gaps inside the active zoom window.
- **Collapse Diagnostics**: Three named `r` presets explain period-2 order, chaos onset, and the period-3 window in plain language.
- **Tweet Asset**: `public/scrub.gif` captures a 4-second scrub across the route to chaos.

---

## Architecture

Static-only. Next.js App Router static export (`output: 'export'`) deployed by AWS Amplify Hosting CI/CD connected to this GitHub repository; `amplify.yml` is the buildspec. No Lambda, no DynamoDB, no API Gateway.

The tweet asset `public/scrub.gif` is regenerated on the author's machine with `npm run gif` (a self-contained pure-JS renderer — no headless browser, no native deps, so `npm ci` on the Amplify build image stays clean) and committed; Amplify serves it as a static file. The script exits 0 as a no-op if `public/scrub.gif` already exists and `--force` is not passed, so a CI regen is harmless.

The visual system follows the previous Experiments series entry: Swiss grid, paper texture, black hairlines, JetBrains Mono labels, and `#e62217` red as the single accent.

---

## Development

Local dev:

```bash
npm install
npm run dev
```

Build the static export (`out/`):

```bash
npm run build
```

Regenerate the tweet asset (after starting `npm run dev`, or standalone — the renderer is self-contained):

```bash
npm run gif              # no-op if public/scrub.gif exists
npm run gif -- --force   # force regenerate
```

Deploy: push to `main`; Amplify rebuilds automatically from `amplify.yml`. To rewire to your own AWS account: Amplify Console → connect this repo → confirm `amplify.yml` → save. The default Amplify Hosting service role needs no extra IAM (no backend).
