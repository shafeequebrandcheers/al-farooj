# Broast Al Furooj – Restaurant Website

Responsive, SEO-ready, single-page restaurant website for **Broast Al Furooj** (Madinah).
Built by Brand Cheers in line with the *Website Development Proposal* (SAR 600, 10–15 working days) and the
*Restaurant Website Design, Development & Delivery SOP*.

Built with HTML5, CSS3 and vanilla JavaScript. It has no frameworks, no backend and no database (SOP 7.4).
All content lives in **`config.js`**.

## Project structure

```
index.html          Page skeleton (semantic sections, no business content)
config.js           ALL content: brand, contact, menu, offers, branches, SEO, analytics
css/variables.css   Design tokens: deep charcoal + warm golden / chilli palette, fonts
css/base.css        Reset, typography, buttons, forms, reduced-motion
css/style.css       Header, hero, menu, offers, gallery, catering, contact, locations, footer
js/schema.js        Shared helpers: Restaurant structured data + WhatsApp links (browser + build)
js/main.js          Renders every section, menu tabs, gallery lightbox, branches/map, navigation
js/enquiry.js       Customer enquiry form → validated → pre-filled WhatsApp message
js/extras.js        Offer bar, favicon, JSON-LD fallback, Google Analytics 4 + click events
build.js            Packages dist/ with SEO tags, JSON-LD, sitemap.xml, robots.txt
images/             Client photos (create this folder; paths like "images/hero.jpg")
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

- Open `index.html` in a browser, **or**
- run `npx serve .` and open the printed URL (use `npx serve -l 5500` and `http://<PC-IP>:5500` to test on a phone).

## Edit content

Edit **`config.js`** only:

- **Contact.** Set `contact.whatsapp` as country code + number, digits only (e.g. `9665XXXXXXXX`). It drives every WhatsApp button and the enquiry form.
- **Menu.** `menu[]` holds categories with `items[]`. Each item takes `name`, `description`, `price` (or `sizes: [{label, price}]`), `image` and `tags` (`spicy`, `new`, `popular`).
- **Branches.** `branches[]` holds one entry per branch. Get `mapEmbed` from Google Maps > Share > Embed a map > copy the `src` value. `schemaHours` uses the format `"Sa-Th 11:00-02:00"`.
- **Images.** Each image field takes `"images/file.jpg"` or a full URL. An empty field shows a styled placeholder. Use compressed JPG/WebP: about 1600px wide for the hero, about 800px for dishes.
- **Catering.** Set `enabled: true` only after the client confirms in writing (SOP 7.4 #9).

## Build & deploy

```
node build.js                                   # uses seo.siteUrl
node build.js --base-url https://www.example.com
node build.js --strict                          # fails while PLACEHOLDER content remains
```

`dist/` gets the title, meta description, Open Graph tags, canonical URL, Search Console verification tag,
Restaurant JSON-LD (with the full menu), `sitemap.xml` and `robots.txt`. Upload `dist/` to the client's host over HTTPS.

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
- [ ] `seo.siteUrl` set, so the canonical URL and sitemap are generated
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
Online ordering, payments, delivery tracking, logins and admin dashboards are **out of scope** (proposal p.13).
This is an SEO-ready build, not an SEO campaign. Rankings are not guaranteed.

## Privacy

Without analytics, the site sets no cookies and stores nothing. If GA4 is enabled, add a privacy notice.
