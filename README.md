# Prithwiraj Das, portfolio

A scroll-driven 3D portfolio. One camera travels through one continuous world, from a mechanical iris to a cube that is missing a single piece. All geometry is original and built in Blender from the scripts in this repository.

## Run it

Requires Node 20.9 or newer.

```bash
npm install
npm run dev          # http://localhost:3000
npm run build && npm start
```

Copy `.env.example` to `.env.local` to change the public address or to receive Web Vitals.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical origin for metadata, sitemap and structured data. Defaults to `https://www.devprithwiraj.in`. |
| `NEXT_PUBLIC_VITALS_ENDPOINT` | Optional. Core Web Vitals are POSTed here as JSON. Nothing is sent when it is empty. |

## Change the content

All copy, links, projects, metrics and dates live in [`src/lib/content.ts`](src/lib/content.ts). A project only shows a "Visit project" button when it has a `live` address.

Three things are drawn in 3D and need more than a text edit:

- **Toolkit keys and the "2026" numerals** have their lettering modelled. Edit `blender/scripts/a10_console.py` or `a09_conduit.py`, then rebuild the asset (see below).
- **Metrics** are drawn one mark per unit in `Field`, in [`stations/Record.tsx`](src/components/three/stations/Record.tsx). Change the counts there when the numbers change.
- **Stills and the social card** are photographs of the site. Run `npm run stills` after a visual change.

## Check it

These need the production server running and Chrome installed.

```bash
npm run typecheck && npm run lint
npm run qa                      # navigation, keyboard, touch, reduced motion, no-WebGL, SEO
npm run perf -- --tier=high     # load weight, vitals, frame time per section
node scripts/shoot.mjs out --size=390x844 --touch hero:0 contact:1   # screenshots at any point
```

URL switches for testing: `?tier=high|mid|low`, `?static` (no WebGL), `?inspect` (exposes `window.__world`).

## Rebuild an asset

```bash
cd blender/scripts
blender --background --factory-startup --python-expr "import sys; sys.path.insert(0, '.'); import run; print(run.assets('a03_burr'))"
cd ../..
npm run assets burr             # compress into public/models
```

## Where things are

| Path | Contents |
| --- | --- |
| `src/lib/journey.ts` | The camera path and the single clock that everything follows |
| `src/components/three/` | The world: rig, materials, post, and one file per group of stations |
| `src/components/sections/` | The page copy, as semantic HTML |
| `src/components/dom/` | Navigation, loader, cursor, controls |
| `blender/` | Asset scripts, `.blend` sources, preview renders, manifest |
| `docs/` | [Creative direction](docs/creative-direction.md), [architecture](docs/architecture.md), [asset catalogue](docs/assets.md) |

## Previous site

`legacy/` keeps the earlier static portfolio. It is not part of the build and is not served. Its `ads.txt`, résumés and project document are still served from `public/` at their original addresses.
