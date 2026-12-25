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

All copy, links, projects, metrics and dates live in [`src/lib/content.ts`](src/lib/content.ts). A project only shows a "Visit project" button when it has a `live` address. When facts change, also move `site.updated` to that day.

Four things are drawn in 3D and need more than a text edit:

- **The toolkit exhibition** has one installation per category and a modelled part for most tools. A new tool needs a place in its piece: see [`stations/ecosystem/pieces.tsx`](src/components/three/stations/ecosystem/pieces.tsx) and the matching `blender/scripts/e0N_*.py`. Its name and note come from `content.ts`.
- **The "2026" numerals** are modelled. Edit `blender/scripts/a09_conduit.py`, then rebuild the asset (see below).
- **Metrics** are drawn one mark per unit in `Field`, in [`stations/Record.tsx`](src/components/three/stations/Record.tsx). Change the counts there when the numbers change.
- **Stills and the social card** are photographs of the site. Run `npm run stills` after a visual change.

## Search and answer engines

[`src/lib/seo.ts`](src/lib/seo.ts) turns the same content into everything a crawler reads, so no fact is written twice:

| Address | What it is |
| --- | --- |
| `/profile` | The whole site as plain text, in questions and answers. Linked from the footer |
| `/llms.txt` | The same facts as Markdown, for language models |
| `/sitemap.xml`, `/robots.txt` | Both pages, with pictures. All crawlers are allowed |
| Structured data | `Person`, `WebSite` and the projects on both pages; `ProfilePage` and `FAQPage` on `/profile` |

## Check it

These need the production server running and Chrome installed.

```bash
npm run typecheck && npm run lint
npm run qa                      # navigation, keyboard, touch, reduced motion, no-WebGL, SEO
npm run perf -- --tier=high     # load weight, vitals, frame time per section
node scripts/shoot.mjs out --size=390x844 --touch hero:0 contact:1   # screenshots at any point
```

URL switches for testing: `?tier=high|mid|low`, `?static` (no WebGL), `?inspect` (exposes `window.__world` and `window.__step(0..6)`, which steps up to a toolkit piece).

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
| `src/lib/ecosystem.ts` | The toolkit exhibition: where each piece stands, how it is framed and lit |
| `src/components/three/` | The world: rig, materials, post, and one file per group of stations |
| `src/components/sections/` | The page copy, as semantic HTML |
| `src/components/dom/` | Navigation, loader, cursor, controls |
| `blender/` | Asset scripts, `.blend` sources, preview renders, manifest |
| `docs/` | [Creative direction](docs/creative-direction.md), [architecture](docs/architecture.md), [asset catalogue](docs/assets.md) |

## Previous site

`legacy/` keeps the earlier static portfolio. It is not part of the build and is not served. Its `ads.txt`, résumés and project document are still served from `public/` at their original addresses.
