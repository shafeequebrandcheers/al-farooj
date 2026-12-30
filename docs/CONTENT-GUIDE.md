# Content guide

**Most changes can be made in the admin panel at `/admin/`, without touching JSON.** See [ADMIN.md](ADMIN.md). This
guide is for editing the files directly.

Everything on the website is in the `content` folder. Open the project in VS Code: it suggests field names, explains
them when you hover, and underlines mistakes.

## Which file?

| To change | File |
|---|---|
| Phone, WhatsApp, social links, offer bar, enquiry form | `site.json` |
| Hero, signature dishes, quality points | `home.json` |
| Dishes, prices, categories | `menu.json` |
| Offers | `offers.json` |
| Address, opening hours, map | `branches.json` |
| Photos in the gallery / reviews | `gallery.json` / `reviews.json` |
| About, catering, FAQ, privacy, and the title and SEO of each page | `pages/…` |
| Landing pages / blog posts | `landing/…` / `blog/…` (one file each) |
| Site address, Google visibility, hosting, robots.txt | `seo.json` |
| Old addresses | `redirects.json` |
| Photo titles, alt text, captions, tags | `media.json` |
| GA4, Tag Manager, ad pixels | `tracking.json` |
| Buttons and small labels | `i18n/en.json`, `i18n/ar.json` |

## Every change

1. Edit the JSON file and save.
2. Run `npm run validate`. Fix anything it lists.
3. Run `npm run preview` and look at the page in both languages.
4. Commit and push to `main`. (Or push to `drafts` for a free preview first; see [ADMIN.md](ADMIN.md).)

## JSON in one minute

- Text goes in quotes: `"price": 20` is a number, `"name"` is text.
- Put a comma between entries, but not after the last one.
- Text in both languages: `{ "en": "Fries", "ar": "بطاطس" }`. Both are required.
- To write a quote inside text, use `\"`.
- Comments are not possible. Use `toConfirm` and `review` for notes.

## Common changes

**Change a price.** In `menu.json`, find the dish and change `price`. Signature dishes update by themselves. Offers have their
own price in `offers.json`.

**Add a dish.** Copy an existing one and give it a new `id`. Add a `slug` to give it its own page.

```json
{
  "id": "6-piece-broast",
  "slug": "6-piece-broast",
  "name": { "en": "6 Piece Broast", "ar": "بروست 6 قطع" },
  "price": 29,
  "image": "images/menu/broast.webp"
}
```

Use `"sizes": [{ "label": { "en": "Large", "ar": "كبير" }, "price": 9 }]` instead of `price` when there are sizes.
`"available": false` hides a dish.

**Add an offer.** Set `endDate` (`YYYY-MM-DD`) and it disappears by itself after that day. An offer with a future `startDate`
appears with the first build on or after that day, so build and deploy again then.

To link an offer to a landing page, add `"landingPage": "page:broasted-chicken-madinah"`.

**Add a branch.** Copy one in `branches.json`, give it a new `slug` and put the coordinates in `mapLink`, `mapEmbed` and `geo`.

**Opening hours.** `"days": "Sa-Th", "open": "11:00", "close": "02:00"`, in 24-hour time. The text for visitors, "Open now" and
the data for Google are all made from this. Put holidays in `specialHours`.

**Change a page address (slug).** Add the old address to `redirects.json`, for both languages:
`{ "from": "/en/menu/old-name/", "to": "/en/menu/new-name/", "type": 301 }`

**SEO of a page.** Add or edit `seo` on the page, dish, category, offer, branch, landing page or post. Leave a field out to use the
automatic value: `title`, `description`, `h1`, `canonical`, `robots`, `sitemap`, `shareTitle`, `shareDescription`,
`shareImage`, `schema`, `schemaTypes`, `customSchema`.

**Blog post or landing page.** Copy `blog/example-post.json` or a file in `landing/`, change it and set `"published": true`.
Blocks: `hero` (large photo banner), `heading`, `text`, `list`, `image`, `columns`, `table`, `video`, `menu`, `branches`, `faq`, `cta`.
`heading` and `text` can have `"align": "center"` or `"end"`. A post's `tags` are shown under it.

**Links and formatting in text blocks and FAQ answers.** `**bold**`, `*italic*`, `__underline__`, `[menu](page:menu)`,
`[Zinger](page:menu/zinger-burger)`, `[site](https://example.com nofollow)`.

**Photos.** Put the file in `images` and use its path. Describe it with `imageAlt`; empty text means decorative.
If `imageAlt` is left out, the alt text from `media.json` is used.

## Confirmed or not

- `"status": "placeholder"` = sample content. `toConfirm` says what the client must approve. Then change it to `"confirmed"`.
- `review` = Arabic that needs a native speaker. Remove the entry once checked.

`npm run launch-check` stays red until both are done.

## Never put in these files

Passwords, secret keys or private notes. Anyone with access to the repository, or to the drafts preview, can read these files. Tokens and keys go only in
GitHub secrets; admin logins go only through `npm run admin:vault`.
