# Architecture

## One clock

`src/lib/journey.ts` holds a list of keyframes written relative to page sections, for example "about, at 45%". On load and on resize they are resolved to scroll offsets and compiled into one scrubbed GSAP timeline that drives `world.rig`: camera position, target, field of view, lens shift, fog, environment and light.

Everything else reads from the same place:

- `world.p[section]` is progress through a section: 0 when it pins, 1 when it releases.
- 3D stations read it inside the render loop.
- Copy sits in `<Beat from to>` elements. One ticker sets `data-state` to `before`, `on` or `after`, and CSS owns the transition.

React does not re-render while scrolling, except when the active section changes.

**Lens shift** (`s: [x, y]`) moves the subject within the frame without turning the camera, so verticals stay vertical while copy gets clear space.

```
{ sec: "about", at: 0.45, p: [...], t: [...], fov: 34, s: [0.4, 0], m: { ...tall pose }, l: { ...short pose } }
```

## The world

Stations sit along one path, in metres (`AT` in `journey.ts`). `<Station>` does three jobs:

1. **Mounts early**, two sections ahead, and preloads the models after that.
2. **Links shaders in the background.** Programs start compiling when the station mounts, and it stays hidden until the driver reports them ready. This removed first-appearance stalls of 125 to 230 ms.
3. **Hides by distance.** On the low tier it also unmounts and frees GPU memory, but only once linking has finished.

**Materials.** Blender materials are placeholders with agreed names (`TITANIUM`, `GRAPHITE`, `OBSIDIAN`, `IVORY`, `GLASS`, `SIGNAL`, `LAMP`, `FLOW`). `dress()` swaps them for one shared library. `FLOW` uses `uv.x` along a path to carry light; `uv.y` offsets each strand. Ambient occlusion is baked into vertex colour.

**The toolkit exhibition** (`stations/ecosystem/`) has its own small material kit per piece (`kit.ts`). Seven spotlights would light everything on the site, so each piece's lamp exists only inside its own materials: it costs one light, and nothing outside the piece sees it. Uniforms carry the state: `lit` (is it this piece's turn), `energy`, and a brightness per tool. All kits share their compiled programs.

`stage` in `ecosystem.ts` lets the camera leave the scroll path. `k` runs from 0, on the path, to 1, at a piece, and `Rig` mixes the two, so stepping up and scrolling away never fight. Captions are HTML, projected from points in the scene. On tall and short frames the poses are worked out from the height of the text itself, so a piece always fits the room that is left.

**Tone mapping.** The high and mid tiers map in the post chain. The low tier has no post chain, so raw shaders include three's tone-mapping chunk, and `Rig` maps the background and fog colours on the CPU. three mixes fog in after tone mapping, which is why both need it.

## Quality tiers

`src/lib/device.ts` picks a tier once. Sharpness comes before frame rate: the canvas matches the screen's own pixels, and drawing is paced to an even beat of the display, 75 fps at most (`Pace.tsx`). The time a fast display would waste on extra frames pays for resolution and edge smoothing.

If a GPU cannot hold about 28 fps for a few seconds, the picture gives way one step at a time (`STEPS` in `Experience.tsx`): 2× MSAA, then 85% resolution, then 70% without MSAA, then no post chain.

| | High | Mid | Low |
| --- | --- | --- | --- |
| Pixel ratio | The screen's, at least 1.5, at most 2 | The screen's, at most 2 | The screen's, at most 2 |
| Pixel budget | 5.6 million | 3.1 million | 2 million |
| Post | Bloom, ACES, SMAA, vignette, grain | Bloom, ACES, vignette | None |
| Edge smoothing | 4× MSAA and SMAA | 4× MSAA | Canvas MSAA |
| Shadows | 2048 | 1024 | None |
| Floor reflection, hero | 1024 | 512 | No |
| Black mirror floor, toolkit | Yes | Yes | No |
| Models | Full | Full | LODs for iris, cortex, terrain, globe |
| Far stations | Kept | Kept | Freed |

The budget only matters on large or dense displays, such as 4K on integrated graphics. The mirror floor redraws the whole scene, so it sleeps once the hero is out of view.

## When 3D is not available

| Case | Result |
| --- | --- |
| No WebGL, or the scene throws | Pinned page over pre-rendered stills |
| Context lost for more than 2.5 s | Same, switched live |
| Reduced motion, or no JavaScript | Still page in normal flow, no canvas |
| Assets stall for 15 s | Loader lifts and the copy is readable |

## Measured

Production build, served locally, Chrome on one laptop (i5-10300H, 16 GB, 1920×1080 at 125% scaling, 144 Hz) that has two GPUs, December 2026. Local serving hides network time, so read load figures as weight, not speed.

| | Desktop, GTX 1650 | Desktop, Intel UHD Graphics | Phone profile, Intel UHD Graphics |
| --- | --- | --- | --- |
| Tier | high (automatic) | mid (automatic) | low (forced) |
| Window, in screen pixels | 1920×913 | 1920×913 | 1170×2532 |
| Canvas | 2304×1095 | 1920×912 | 780×1688 |
| Average frame rate over a full scroll | 71 fps (paced) | 45 fps | 72 fps (paced) |
| Toolkit exhibition | 68 fps | 36 fps | 72 fps |
| Slowest section | not recorded | 32 fps (hero) | not recorded |
| Downloaded before the first view | 2.5 MB | 2.5 MB | 2.3 MB |
| Downloaded for the whole page | 4.5 MB | 4.4 MB | 3.8 MB |
| Largest Contentful Paint | 1.6 s | 0.8 s | 0.8 s |
| Cumulative Layout Shift | 0.0001 | 0.0001 | 0.0001 |

Each column is a single run. On a two-GPU laptop Chrome uses the integrated GPU by default; pass `--discrete` to `scripts/perf.mjs` to measure the other one, and `--dpr` to match a display's scaling. Other programs drawing on the same GPU lower these figures.

The phone column is a phone-sized window on a laptop. It checks the low tier's workload, not a phone's speed. No real phone has been tested. Frame rate depends on the device, and no fixed rate is promised.

## Known limits

- Textures are WebP, not KTX2, because the encoder was not available on the build machine. They total about 390 KB. The largest texture is the 400 KB environment map.
- React Three Fiber 9 still uses `THREE.Clock`. Its deprecation notice is filtered in `Experience.tsx`; remove the filter once R3F moves on.
