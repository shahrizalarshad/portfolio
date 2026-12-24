# Shahrizal Arshad — Portfolio

Personal portfolio for **Shahrizal Arshad** — ERP systems, websites, and landing pages for small businesses.

## Stack

- **Framework:** Next.js 16 (App Router, `cacheComponents`) + React 19 + TypeScript
- **Styling:** Standalone vanilla CSS ([`app/globals.css`](app/globals.css))
- **3D:** Blender (`bpy`) for models and stills, `three` for the live hero
- **Typography:** `Bricolage Grotesque Variable` via `@fontsource-variable/bricolage-grotesque`

## Editing Content

All text, client logos, and case studies live in two files:

- `lib/content.ts` — site info, headline, clients, projects, services, and about copy
- `lib/cases.ts` — full case studies rendered at `/work/[slug]`

## 3D Hero

The homepage hero is modelled and animated in Blender, then played in the browser with `three` as the visitor scrolls.

- `blender/hero.py` builds the pieces, the movement and the camera. `blender/textures.py` draws the text on the papers, chats and phones.
- `components/hero3d/` loads `public/3d/hero.glb` after the page has loaded. Visitors who ask for reduced motion, save data or have no WebGL get the Blender stills instead.
- To rebuild the assets: install `bpy pillow fonttools brotli` for Python 3.13, then run `PYTHON=/path/to/python3.13 blender/build.sh`.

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
