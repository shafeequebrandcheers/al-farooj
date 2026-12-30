# Broast Al Furooj – Restaurant Website

Bilingual (English + Arabic) restaurant website for **Broast Al Furooj** (Madinah), built by Brand Cheers.

HTML5, CSS3 and vanilla JavaScript, with no backend, database or admin panel. All content **and all SEO settings**
live in **`config.js`**. `npm run build` turns them into real, crawlable pages under `/en/` and `/ar/`.

## Project structure

```
config.js           ALL content and SEO: pages, menu, offers, branches, FAQ, landing pages, blog, redirects, tracking
index.html          Home page layout (also the template for every other page)
css/                variables (design tokens), base, style (home sections), pages (inner pages)
i18n/               Interface labels in English and Arabic
js/                 main (renders sections), enquiry (form), extras (consent + tracking), i18n, schema (helpers)
build.js            Builds dist/: pages, sitemap.xml, robots.txt, 404.html, redirects; checks for mistakes
build/              content (page HTML), schema-graph (structured data), images (resized copies)
images/             Photos
```

## Sections (proposal → website)

| Proposal feature           | Where                                                           |
|----------------------------|-----------------------------------------------------------------|
| Homepage                   | Offer bar, food-led hero, feature strip, quick CTAs              |
| About Us                   | `#about`: intro + quality/preparation pillars                  |
| Digital Menu               | `#menu`: category tabs, photo, description, SAR price, sizes, tags |
| Signature Dishes & Offers  | `#signature`, `#offers`                                         |
| Food Gallery               | `#gallery`: responsive grid + lightbox                          |
| WhatsApp Integration       | Floating button, header/hero CTAs, per-dish “Order” links. All use **one** number: `contact.whatsapp` |
| Customer Enquiry Form      | `#contact`: name, contact number, enquiry type, branch, message |
| Location & Contact         | `#locations`: one card per branch, hours, directions, Google Map |
| Catering & Events          | `#catering`: shown only when `catering.enabled: true`          |

Empty sections hide themselves, along with their nav links.

## Run locally

```
npm install        # once
npm run build
npm run preview    # open the printed address
```

Opening `index.html` directly shows a quick preview of the home page only. The other pages exist only after a build.

## Edit content

Edit **`config.js`** only:

- **Contact.** Set `contact.whatsapp` as country code + number, digits only (e.g. `9665XXXXXXXX`). It drives every WhatsApp button and the enquiry form.
- **Menu.** `menu[]` holds categories with `items[]`. Each item takes `name`, `description`, `price` (or `sizes: [{label, price}]`), `image` and `tags` (`spicy`, `new`, `popular`).
- **Branches.** `branches[]` holds one entry per branch. Get `mapEmbed` from Google Maps > Share > Embed a map > copy the `src` value. `schemaHours` uses the format `"Sa-Th 11:00-02:00"`.
- **Images.** Each image field takes `"images/file.jpg"` or a full URL. An empty field shows a styled placeholder. Use compressed JPG/WebP: about 1600px wide for the hero, about 800px for dishes.
- **Catering.** Set `enabled: true` only after the client confirms in writing (SOP 7.4 #9).

## SEO: what to edit in `config.js`

| To change | Edit |
|---|---|
| Title, description, H1, canonical, robots, social image, structured data | The `seo: { ... }` block of that page, dish, category, offer, branch or post. The full field list is in the comment above `pages` |
| Give a dish, category, offer or branch its own page | Add a `slug` |
| New landing page | Copy an entry in `landingPages` |
| New blog post | Copy the example in `blog.posts` and set `published: true` |
| FAQ, privacy policy | `pages.faq.items`, `pages.privacy.blocks` |
| Image alt text | `imageAlt` next to the image |
| Changed a slug | Add the old address to `seo.redirects` |
| robots.txt | `seo.robotsTxt` |
| Tracking IDs | `analytics` |

Focus and secondary keywords and drafts are left out of the built site.
The build stops on broken `page:` links, duplicate or invalid slugs, redirect loops and invalid custom JSON-LD,
and warns about long or repeated titles.

## Build & deploy

```
npm run build                                   # uses seo.siteUrl
node build.js --base-url https://www.example.com
node build.js --strict                          # fails until the site is ready to launch
```

Upload the contents of `dist/`. Set `seo.hosting` to match the host: GitHub Pages cannot send real 301/302 redirects
(it gets redirect pages instead); `netlify`, `cloudflare` and `apache` can.
HTTPS and www / non-www are set at the host.

## Go-live checklist

**Content.** Everything marked `// PLACEHOLDER` in `config.js` is sample content. Replace it with client-confirmed data. Never publish unconfirmed information (SOP 7.2).
- [ ] Logo and brand colours (update `css/variables.css` if needed)
- [ ] WhatsApp number and phone numbers
- [ ] Branches, addresses, opening hours, map embeds, geo coordinates
- [ ] Full menu with confirmed prices
- [ ] About text, signature dishes, offers
- [ ] Food and ambience photos, plus `images/og.jpg` (1200×630) for link previews
- [ ] Social links
- [ ] Catering confirmed yes or no
- [ ] `node build.js --strict` passes

**SEO-ready (SOP 7.5)**
- [ ] `seo.siteUrl` set to the final https address
- [ ] `seo.allowIndexing: true` (until then every page is `noindex`)
- [ ] FAQ, privacy policy and landing page wording approved
- [ ] `analytics.googleAnalyticsId` set (GA4)
- [ ] `seo.googleSiteVerification` set, or the site verified via DNS; sitemap submitted in Search Console
- [ ] Rich Results Test passes for the Restaurant structured data
- [ ] Google Business Profile guidance sent (name, address and phone must match the website exactly)

**QA (SOP 7.6)**
- [ ] Mobile, tablet and desktop; Chrome, Safari, Firefox, Edge
- [ ] Every WhatsApp button opens the correct number with the correct message
- [ ] Enquiry form message arrives on the agreed WhatsApp
- [ ] Map and directions correct for every branch
- [ ] Menu items and prices match the client's list
- [ ] HTTPS active; no out-of-scope features

## Scope notes

The enquiry form opens WhatsApp with a pre-filled message, and the visitor presses Send. Nothing is stored.
SEO content is edited in `config.js`; there is no admin panel.
Online ordering, payments, delivery tracking, logins and admin dashboards are **out of scope** (proposal p.13).
This is an SEO-ready build, not an SEO campaign. Rankings are not guaranteed.

## Privacy

Tracking tools load only after the visitor accepts the cookie notice, which appears only when a tracking ID is set.
Language and consent choices are kept in the visitor's browser.
