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

**Tone mapping.** The high and mid tiers map in the post chain. The low tier has no post chain, so raw shaders include three's tone-mapping chunk, and `Rig` maps the background and fog colours on the CPU. three mixes fog in after tone mapping, which is why both need it.

## Quality tiers

`src/lib/device.ts` picks a tier once. `PerformanceMonitor` then lowers resolution first, and drops post only if the lowest resolution still cannot hold 30 fps.

| | High | Mid | Low |
| --- | --- | --- | --- |
| Pixel ratio | up to 1.75 | up to 1.4 | up to 1.25 |
| Post | Bloom, ACES, vignette, grain, 2× MSAA | Bloom, ACES, SMAA | None |
| Shadows | 2048 | 1024 | None |
| Floor reflection | Yes | No | No |
| Models | Full | Full | LODs for iris, cortex, terrain, globe |
| Far stations | Kept | Kept | Freed |

## When 3D is not available

| Case | Result |
| --- | --- |
| No WebGL, or the scene throws | Pinned page over pre-rendered stills |
| Context lost for more than 2.5 s | Same, switched live |
| Reduced motion, or no JavaScript | Still page in normal flow, no canvas |
| Assets stall for 15 s | Loader lifts and the copy is readable |

## Measured

Production build, served locally, Chrome on one laptop (i5-10300H, 16 GB) that has two GPUs, December 2026. Local serving hides network time, so read load figures as weight, not speed.

| | Desktop, GTX 1650 | Desktop, Intel UHD Graphics | Phone profile, Intel UHD Graphics |
| --- | --- | --- | --- |
| Window | 1440×810 | 1440×810 | 390×844 @2× |
| Tier | high (automatic) | mid (automatic) | low (forced) |
| Average frame rate over a full scroll | 143 fps | 97 fps | 144 fps |
| Frames over 34 ms | 0.0% | 0.1% | 0.0% |
| Downloaded before the first view | 2.0 MB | 2.0 MB | 1.9 MB |
| Downloaded for the whole page | 3.1 MB | 3.1 MB | 2.7 MB |
| Largest Contentful Paint | 1.5 s | 0.8 s | 0.8 s |
| Cumulative Layout Shift | 0.0001 | 0.0001 | 0.0001 |

Each column is a single run on the final build; the Intel desktop figure ranged from 80 to 97 fps between runs. Forcing the high tier on the Intel GPU gave 56 to 65 fps across runs. On a two-GPU laptop Chrome uses the integrated GPU by default; pass `--discrete` to `scripts/perf.mjs` to measure the other one.

The phone column is a phone-sized window on a laptop. It checks the low tier's workload, not a phone's speed. No real phone has been tested. Frame rate depends on the device, and no fixed rate is promised.

## Known limits

- Textures are WebP, not KTX2, because the encoder was not available on the build machine. They total about 60 KB, so the gain would be small. The largest texture is the 400 KB environment map.
- React Three Fiber 9 still uses `THREE.Clock`. Its deprecation notice is filtered in `Experience.tsx`; remove the filter once R3F moves on.
