# Shahr Studio

Website of **Shahr Studio**, run by Shahrizal Arshad: ERP systems, websites, and landing pages for small businesses.

## Stack

- **Framework:** Next.js 16 (App Router, `cacheComponents`) + React 19 + TypeScript
- **Styling:** Standalone vanilla CSS ([`app/globals.css`](app/globals.css))
- **3D:** Blender (`bpy`) for models and stills, `three` for the live hero
- **Typography:** `Bricolage Grotesque Variable` via `@fontsource-variable/bricolage-grotesque`

## Editing Content

All text, client logos, and case studies live in two files:

- `lib/content.ts` — site info, headline, clients, projects, services, and about copy
- `lib/cases.ts` — full case studies rendered at `/work/[slug]`

## 3D Scenes

Everything 3D is modelled and animated in Blender, then played in the browser with `three` as the visitor scrolls.

- `blender/hero.py` builds the hero: loose pieces, the block, then the 26 branch tiles (9 x 3, or 3 x 9 for phones). Played by `components/hero3d/`.
- `blender/work.py` builds the phone, bouquet and village map for Selected work, and the block in the contact section. Played by `components/flow3d/`, which also flies one yellow cube from object to object.
- `blender/textures.py` draws the text on papers, screens and the map.
- To give a new project its own object: add a function to `BUILD` in `blender/work.py` with an empty named `core`, add the name to `blender/build.sh`, and set `art` on the project in `lib/content.ts`.
- Visitors who ask for reduced motion, save data or have no WebGL get the Blender stills instead.
- To rebuild the assets: install `bpy pillow fonttools brotli` for Python 3.13, then run `PYTHON=/path/to/python3.13 blender/build.sh` (add `glb` or `stills` to build only those).

"Play the story" (`components/StoryPlayer.tsx`) scrolls the home page by itself and rests at each section. Any scroll, tap or key hands control back to the visitor. The rests are listed in `findStops`. Its music plays only while the story runs and follows the scenes (`lib/sound.ts`). The score is original: `audio/score.py` writes it, plays it with the MIT-licensed MuseScore_General instruments and saves `public/audio/`.

"Case study" links use React's `ViewTransition`, so the object grows into the case study page in browsers that support it.

## Client Documents

Branded quotation, contract, invoice and receipt templates live in [`templates/`](templates/README.md). They are not part of the website build.

## Environment Variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Public contact email displayed in CTAs and footer |
| `NEXT_PUBLIC_SITE_URL` | Optional canonical site URL (auto-detects `VERCEL_PROJECT_PRODUCTION_URL` on Vercel) |

## Local Development

```bash
npm install
npm run dev
```

Build and verify production output:

```bash
npm run build
npm start
```
