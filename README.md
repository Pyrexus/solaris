# SOLARIS

[**Launch SOLARIS**](https://solaris-pyrexus.pages.dev/) · [Scientific notes](public/science.md) · [Texture credits](public/attribution.md) · [Build and browser checks](https://github.com/Pyrexus/solaris/actions)

Fly between the Sun, eight planets, five dwarf planets and 22 moons in a real-time WebGL simulation. Follow Earth through a sunrise, watch the Galilean moons cross Jupiter, or speed up the clock to compare planetary orbits.

![The Sun and all eight planets in presentation mode](docs/screenshots/overview.jpg)

## Explore

- Select a planet to see its moons. Presentation mode hides neighboring systems whose enlarged orbits could overlap. Scientific mode keeps all the bodies in view at their common scale.
- Fly into the [asteroid belt](https://solaris-pyrexus.pages.dev/?view=belt) from **Explore** and orbit a tumbling rock. The generated belt uses varied sizes, shapes and orbital inclinations. Rock sizes and apparent density are exaggerated.
- Open [Mars signal time](https://solaris-pyrexus.pages.dev/?view=light-time&date=2026-12-14), explore daily one-way light times in 2026–27, and copy a link or open the selected date in the simulation. You can also link to a [specific world at noon UTC](https://solaris-pyrexus.pages.dev/?body=callisto&date=2027-01-30).
- Explore the Sun, planets, moons and dwarf planets with locally hosted textures, individually lit surfaces, ring shadows, Earth’s city lights and clouds, and an animated solar atmosphere.
- The overview starts with small WebP maps. Close-ups of Earth, Mars, Mercury and the Moon load 4K maps on supported desktop displays and 2K maps on smaller or touch displays.
- Drag to orbit, scroll or pinch to zoom, and use a right-drag or two fingers to pan. The searchable **Explore** menu reaches every object. Press **Space** to pause or resume and **Esc** to go back.
- Pause or accelerate the clock. Presentation mode enlarges worlds and compresses distances. Scientific mode uses the same scale for diameter and distance. Both modes retain enlarged markers and asteroid-belt particles so their structure remains visible.
- The simulation starts on March 23, 2013, with one simulated hour passing each second. Fixed Keplerian orbits approximate real motion. WebGL 2 enables the 3D view, and the catalog remains available without it.

<p align="center">
  <img src="docs/screenshots/earth.jpg" width="74%" alt="Earth with cloud cover and the planetary details panel" />
  <img src="docs/screenshots/saturn-mobile.jpg" width="21%" alt="Saturn and its rings on a phone screen" />
</p>

![A simulated asteroid seen up close in the main belt](docs/screenshots/belt.jpg)

## Run locally

Requirements are Node.js 22.12 or newer and npm.

```sh
npm ci
npm run dev
```

The Vite development server prints its local address. `npm run check` runs TypeScript, `npm test` runs the Kepler and clock tests, and `npm run build` creates the static site in `dist/`.

## Deploy to Cloudflare Pages

Use an authenticated Wrangler session and an existing Pages Direct Upload project. For a fork, replace the project name with your own.

```sh
npm run build
npx wrangler whoami
npx wrangler pages deploy dist --project-name solaris-pyrexus --branch main
```

The site is entirely static. To check the public deployment, run the **Verify** workflow in GitHub Actions with **Test the public Pages deployment** enabled. It exercises the scene at desktop and mobile sizes and saves screenshots.

## Project map

```text
src/
├── components/
│   ├── camera/       # Focus transitions and touch-enabled orbit controls
│   ├── effects/      # Instanced stars and the illustrated nebula
│   ├── interface/    # Planet dock, clock, navigation and data panel
│   ├── planets/      # Reusable surface and atmosphere renderer
│   └── solar-system/ # Orbits, asteroid belt, Kuiper belt and R3F scene
├── data/             # Celestial-body catalog and element sources
├── shaders/          # GLSL surface and solar-corona shaders
├── store/            # Simulation clock, positions and UI state
└── utils/            # Kepler orbit solver
public/
├── textures/         # Locally hosted surface maps
├── attribution.md    # Texture credits and licenses
└── science.md        # Scientific sources and model limits
docs/screenshots/     # Captures from the running application
tests/
├── browser.mjs       # Playwright interactions and rendering checks
└── orbits.mjs        # Orbital, catalog and time-integration tests
```

## Technology

React 19 · TypeScript · Vite · Three.js · React Three Fiber · Drei · postprocessing · Zustand · Tailwind CSS · Lucide React · Cloudflare Pages.
