# Broast Al Furooj – Restaurant Website

Bilingual (English + Arabic) restaurant website for **Broast Al Furooj** (Madinah), built by Brand Cheers.

A static site with no database or backend. An admin panel at `/admin/` edits the content through GitHub
([docs/ADMIN.md](docs/ADMIN.md)). **All content is in `content/*.json`.** The build checks it and
writes real, crawlable pages under `/en/` and `/ar/`.

**To change text, prices, offers, branches or SEO, read [docs/CONTENT-GUIDE.md](docs/CONTENT-GUIDE.md).**

## Commands

| Command | What it does |
|---|---|
| `npm install` | Once per computer (Node.js 24, or 22.13 and newer) |
| `npm run validate` | Checks the JSON files in a few seconds |
| `npm run preview` | Builds and serves the site locally |
| `npm test` | Builds a temporary copy and checks pages, links, SEO tags and common mistakes |
| `npm run build` | Writes the finished site to `dist/` |
| `npm run launch-check` | Fails while anything is unconfirmed or staging settings are on |

## Workflow

Edit JSON (or use the admin panel) → `npm run validate` → `npm run preview` → commit → push.

- Push to `drafts`: GitHub Actions builds a preview that is not indexed (published only with Netlify).
- Push to `main`: GitHub Actions runs the tests and deploys the site. If a test fails, nothing is deployed.

See [.github/workflows/deploy.yml](.github/workflows/deploy.yml) and [docs/ADMIN.md](docs/ADMIN.md) for the secrets it needs.

## Structure

```
content/            Everything you edit (JSON)
admin/              Admin panel (static; saves to GitHub). Setup: docs/ADMIN.md
scripts/            CI access check, build id, admin login vault
schemas/            Rules and editor hints for each JSON file
images/             Photos
src/build/          load → validate → routes → page-seo → render → site (writes dist/)
                    also structured-data, images (resized copies), redirects
src/templates/      layout.html, sections (home sections), content (inner pages), elements (shared parts)
src/client/         Browser behaviour only: tabs, slider, gallery, branches, offers, form, tracking
src/shared/         Helpers used by both the build and the browser
src/styles/         tokens (colours, fonts, spacing), base, one file per section
tests/              Automated checks
build.js            Command line
```

Rules that keep it simple:
- Content is created once, at build time. Browser scripts only add behaviour.
- Each fact is stored once. Signature dishes take their price from the menu, and hours text comes from the opening times.
- Styles are joined in the order listed in `src/build/site.js`; later files win.

## Hosting

**Now: GitHub Pages.** The workflow publishes there by default (`--hosting github`).
**Later: Netlify.** Add the secrets from [docs/ADMIN.md](docs/ADMIN.md), then set the repository variable `DEPLOY_TARGET`
to `netlify`.

With `hosting: "netlify"` the build writes `_redirects` and `_headers`. To move host, set
`hosting` in `content/seo.json` to match. GitHub Pages cannot send real 301/302 redirects and gets redirect
pages instead; `netlify`, `cloudflare` and `apache` (cPanel) can. For other hosts, upload the contents of `dist/`.
HTTPS and www / non-www are set at the host.

## Go-live checklist

- [ ] `siteUrl` set and `allowIndexing: true` in `content/seo.json`
- [ ] `npm run launch-check` passes (all content confirmed, Arabic reviewed)
- [ ] Client photos in place, plus `images/og.jpg` (1200 x 630)
- [ ] Tracking IDs set and events checked in GA4 / Tag Manager
- [ ] Search Console verified and sitemap submitted; Rich Results Test passes
- [ ] Every WhatsApp, call and directions button tested on a phone
- [ ] Google Business Profile details match the website exactly

## Scope

The enquiry form opens WhatsApp with a ready message; the site stores nothing. Tracking starts only after the visitor
accepts. Online ordering and payments are out of scope.
