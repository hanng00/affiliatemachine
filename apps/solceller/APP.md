# App: solceller

> Interactive solar calculator (solkalkylatorn.se): the user types their address,
> the satellite map zooms to their house and **proposes their roof** (tap another house or drag over it to
> correct it), and we instantly
> estimate panels, production, savings, payback and grönt avdrag — then hand off to a
> solceller quote-request lead-gen partner. Static — no Worker.

The differentiator: incumbents (Energify, Solara, Hemsol) are text + a form. This is
the only Swedish tool that collapses intent→offer by letting you draw your own roof.

## Composition

- **React Router** (`BrowserRouter`) under a shared `Layout`: `/`, `/villa`, `/brf`, `/brf/guide` and a not-found page.
- `components/RoofTool.tsx` is the shared top of `/` and `/brf`: address search on a roof photo,
  which the map + estimate (`Estimate.tsx`, `LeadCapture.tsx`) replace after a search. It tells
  `Layout` whether the header lies on the photo.
- The page **prerenders fully** (H1, "så funkar det", grönt-avdrag explainer, FAQ,
  WebSite + FAQPage JSON-LD) so it ranks without JS. The interactive parts are
  **client-only islands**, lazy-loaded so they never enter the SSR/prerender pass:
  - `components/RoofMap.tsx` — address geocode via `lib/geocode.ts` (Google Places
    API New, Nominatim fallback) → Leaflet map on Google satellite tiles → building
    outlines from OSM (`lib/buildings.ts`) → proposed house, tap or brush to correct. Emits
    `onAreaChange(sqm)` with the counted area and sketches example panels in it. Picking the house,
    halving the roof and turning paint into a roof live in the domain (`roof-outline.ts`).
- Business math lives in `@affiliate/solar-calculator` (domain), never in the app.
- Config:
  - `src/config/site.ts` — name/domain/SEO/nav (GA4/GTM empty until provisioned).
    `contact` (name, reply time, photo) is null until known; the copy then says "vi" and promises
    no reply time.
  - `src/config/affiliates.ts` — the quote-partner lead card(s). **Placeholder tracking
    URLs** until a solar quote program is approved. This is the only money surface.
- Consumes `@affiliate/analytics`, `@affiliate/seo`, `@affiliate/sites`, `@affiliate/solar-calculator`.

## Build / Deploy

Native Vite SSG (same pattern as the rest of the portfolio): client build → SSR build
(`entry-server.tsx`) → `prerender.ts` writes one static file per route plus `404.html`. Cloudflare Pages, no Worker.
`deploy` = `bun run build && npx wrangler pages deploy dist --project-name=solceller --branch=production`
(`--branch=production` required, see other apps' notes).

## Money & truth

We only **estimate** from the user's drawn area + public assumptions (Energimyndigheten
~950 kWh/kWp, ~17 000 kr/kWp; Skatteverket grönt avdrag 15 %, max 50 000 kr/person). The
**binding quote always comes from the partner** — we never quote a price ourselves. This
keeps the site safe under the truth guardrail and marknadsföringslagen. Disclosure strip +
`rel="nofollow sponsored"` on the CTA, consent banner via `@affiliate/analytics`.

## Known Gaps / before live revenue

- **No domain bought, no Pages project** yet — validate on `solceller.pages.dev` first
  (escalation: domain purchase).
- **GA4/GTM ids empty** in the registry → analytics no-ops until provisioned.
- **Affiliate tracking URL is a placeholder** → CTA works but earns nothing until a
  solceller quote program is approved and the real URL is dropped into `config/affiliates.ts`.
- Map needs network at runtime (Google Places + Google satellite tiles + OSM Overpass
  for building footprints). Without `VITE_GOOGLE_MAPS_API_KEY` the search falls back to Nominatim.

## Decision Log

**(2026-12-27): Roof count kept by the worker, without personal data**
`POST /roof` counts different roofs per rolling 30 days, for the line by the lead form (hidden under 50). The
browser sends five hex digits of a hash of the search point, shared by about ten Swedish buildings, so repeats
collapse without storing an address or anything on the device. Hand-found houses aren't counted. GA4 wasn't
used, since it only sees visitors who accept cookies and has no public read access.

**(2026-12-27): Flat HTML files, a real 404, and page numbers from the calculator**
Pages were written as `villa/index.html`, which Cloudflare Pages serves at `/villa/` and redirects `/villa` to,
so canonicals and the sitemap pointed at redirects. They are now `villa.html`. `404.html` replaces the
`_redirects` catch-all, which Cloudflare ignored as a loop, so unknown addresses no longer return the home page
with status 200. Prices, savings and payback on `/villa` and `/brf/guide` are computed by the domain package
instead of typed in, because the old tables contradicted the tool. Official sources live in
`src/config/sources.ts`; bump `factsChecked` only after rechecking them. No llms.txt: Google says it ignores it.

**(2026-12-27): Proposed roof + brush instead of corner drawing; one roof side by default**
The outline lookup took the first building Overpass listed within 30 m, which is not the nearest. It
now takes the building the address lies in, else the nearest house. Visitors correct it by tapping a
house or dragging roughly over (or around) the roof; that snaps to a known building when there is one.
An existing marking can be extended or erased ("Sudda"), and corrections never snap back. The eraser only
shows once there is something to erase, and the gesture is demonstrated until the first touch. The copy
says "markera", never "måla", which reads like a painting service.
The villa estimate counts the more southern half of the roof, split along its long side, because the
whole footprint gave a median house 17.6 kWp. BRF still starts with the whole roof, since those are
often flat. Both can be switched on the map.

**(2026-12-27): Redesign around a roof photo; map loads after the search**
White and fog surfaces, thin lines, one family (Familjen Grotesk), and orange only on the main
button. The opening is a Swedish aerial photo with the outline and panels drawn as SVG
(`RoofPhoto.tsx`), because drawing on your own roof is what sets the tool apart. Leaflet now loads
on the first search instead of on every visit. The photo is CC BY 4.0, so the footer credit must
stay as long as the photo does. The old "Din elkostnad per år" bars are gone: they showed the value
of the solar production, not the visitor's bill.

**(2026-06-13): Google Places API (New) for address search, Nominatim as fallback**
Nominatim resolved small/partial Swedish addresses poorly (especially in smaller
areas), hurting the search → map → draw flow. Switched address autocomplete +
geocoding to Google Places API (New) via `src/lib/geocode.ts`, keyed by
`VITE_GOOGLE_MAPS_API_KEY` (client-side, so it needs HTTP-referrer + API
restrictions in Google Cloud Console). When the key is unset the lib transparently
falls back to Nominatim, so key-less builds still work. This relaxes the original
zero-cost stance for the search box only — Places is billed per session, but a
session token batches each search's keystrokes + details call into one billable
unit. Map tiles and the OSM Overpass building-footprint lookup are unchanged.

**(initial): Leaflet + free Esri satellite tiles over Google Maps**
Google Maps satellite + drawing is billed per load and needs a public API key (cost +
key-leak risk) — conflicts with the cost=0 guardrail. Leaflet + Esri World Imagery +
`leaflet-draw` + `turf` gives the same draw-your-roof UX with zero cost and no key.

**(initial): Interactive parts are lazy client-only islands**
Leaflet and Three.js both touch `window`; rendering them in the prerender pass would crash
it and add nothing for crawlers. `lazy()` + `Suspense` keeps them out of the SSR HTML, so
the page stays a fully prerendered, indexable document with the tool hydrating on top.
