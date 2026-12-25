# Creative direction and design system

## The idea

An engineer's portfolio should show how things are put together. Every object here is an assembly that comes apart to explain itself, and the last one is unfinished: a cube with one piece missing, which seats itself when a visitor reaches for the contact button.

| Section | Object | What it says |
| --- | --- | --- |
| Hero | Mechanical iris, 16 blades | Opens so you can pass through it |
| About | Burr-puzzle cube | "Beyond writing code. I engineer systems." The parts separate |
| Capabilities | A six-level shaft | One machine per discipline, one floor at a time |
| Omnivra | A network of six departments | Specialised agents around one coordinator |
| AI Humanizer Pro | Pin screen, 4,640 pins | The same word, first in a machine's voice, then a person's |
| LULC | Globe of pins, a satellite, six index sheets | Six readings of the same ground |
| ESP32 NAS | The board as a city | Storage, access point and clients, wired by pin number |
| Experience | A conduit that starts at 2026 | Six junctions, one per contribution; the line keeps going |
| Metrics | One mark per unit | 5K+ is 5,000 marks and 50K+ is 50,000 points |
| Toolkit | Seven installations in one dark gallery | Step up to one and its parts answer to the tools they stand for |
| Research | Terrain under a scanner | Classified into six land-cover classes over eight periods |
| Education | Cipher cylinder | Cybersecurity minor |
| Contact | The cube again, one piece short | You complete it |

## Rules

1. **Nothing decorative floats.** If an object is on screen, the copy beside it refers to it.
2. **Cyan means signal.** It marks something carrying information: a lit slot, a travelling pulse, a selected key. It is never a wash or a background.
3. **One ivory room.** The lights come on for Experience and Metrics, the factual part of the page. Everything before and after is dark.
4. **No two sections share a composition.**
5. **Numbers are attributed.** Metrics are captioned as reported on the résumé, and never animate like live counters. The terrain is captioned as illustrative.

## The toolkit exhibition

Each category is its own installation, with its own construction, light and movement. None of them borrows another's shape.

| Piece | Form | How a tool shows itself |
| --- | --- | --- |
| Programming | Five lines of cast type between two laminated braces | Its line comes forward and the caret moves to it |
| Frontend | One page taken apart into four layers | The stack opens around its layer |
| Backend | A tower of three machines on one spine | Its modules part and the light inside gets out |
| AI | Thirteen woven rings narrowing to a point, around a crystal core | Its crystal grows and its link brightens |
| Database | A building of glass floors and stored records | Relations light up, the block lifts, or the terraces slide out |
| Cloud & DevOps | A track that lifts containers into a hanging cloud of them | Its region stirs, containers speed up, or the gates light |
| Data | A wall of cells above a theatre of bars | The bars rise, or the wall steps forward |

- **Wide frames** hang all seven at once. Names hang beside each piece and are always readable; hovering one adds its note and brings the lights to it. Clicking steps closer. Escape, "All seven" or simply scrolling on steps back.
- **Phones, upright tablets and very short windows** walk past them one at a time, with the piece above and the text below.
- **Without WebGL, with reduced motion or without JavaScript** it reads as a printed catalogue, with every note written out.

## Colour

| Token | Value | Use |
| --- | --- | --- |
| `obsidian` | `#08090a` | Ground |
| `graphite` | `#1b1d20` | Menu surface, structure |
| `titanium` | `#a6aaae` | Machined parts, secondary type |
| `ivory` | `#efe8da` | Primary type, buttons |
| `signal` | `#5fd6ea` | Active state only |

## Type

| Role | Face | Notes |
| --- | --- | --- |
| Display | Host Grotesk 500 | Tight tracking, uppercase for statements, sentence case for names |
| Accent | Instrument Serif Italic | Categories, dates, asides |
| Body | Geist | About 16px on phones; notes and captions go slightly smaller |
| Technical | IBM Plex Mono | Technology lists only |

Sizes answer to viewport height as well as width, so a 1366×650 laptop window keeps the same composition as a 1440p monitor. Past 1800px the root size grows with the frame.

## Layouts

Layout follows the shape of the frame, and the camera switches poses on the same query (`TALL` in `journey.ts`).

| Variant | When | Composition |
| --- | --- | --- |
| `wide` | 640px or wider, landscape | Object and copy side by side, or copy along the ground line |
| `tall` | Phones and upright tablets | Object above, copy below |
| `short` | Landscape under 560px high | Smaller type, secondary lists removed |

## Motion

- Scroll drives the camera. It is never hijacked: native touch momentum, native keyboard, light smoothing on the mouse wheel only.
- Copy enters once and leaves once. Headline lines hinge up out of the page or slide from behind a mask.
- Long jumps from the navigation cut behind a short fade, like a film edit, so nobody is dragged through the whole world.
- With reduced motion, the site is a different page: a still scene per section, normal document flow, no camera, no WebGL. The same layout serves visitors without JavaScript.
