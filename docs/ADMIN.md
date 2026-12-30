# Admin panel – setup and use

> The site is on **GitHub Pages** for now: Publish updates the live site, but there is no drafts preview. This guide
> describes the Netlify setup. It starts working once the repository variable `DEPLOY_TARGET` is set to `netlify`.

The admin panel is at **`/admin/`** on the live site. It edits the same `content/*.json` files as VS Code, but through
forms. There is no server and no database. The panel saves straight to GitHub, and GitHub Actions builds the site and
uploads it to Netlify.

```
Admin panel (browser) ──Save draft──▶ GitHub branch "drafts" ──▶ Actions ──▶ Netlify preview (free)
                       ──Publish────▶ GitHub branch "main"   ──▶ Actions ──▶ Netlify live site
```

- **Save draft** commits to `drafts`. Actions builds a preview at the drafts address. Google is told not to index it.
- **Publish** merges `drafts` into `main`. Actions tests the site and deploys it live. If a test fails, nothing goes live.
- Each live deploy uses Netlify credits: about **20 publishes a month** on the free plan. Previews and failed builds are
  free. The dashboard shows how many publishes are left. Save drafts often, and publish once you have checked them.
- The daily rebuild at 21:15 UTC deploys only if the output changed, for example when a scheduled post's date arrives.

## One-time setup

### 1. Netlify site

1. In Netlify, choose **Add new project → Deploy manually** and drop any folder (it is replaced by the first deploy).
   If you link the GitHub repo instead, go to **Project configuration → Build & deploy → Stop builds**. GitHub Actions
   does the building, and Netlify building too would use credits twice.
2. Add your domain under **Domain management**. Netlify sets up HTTPS.
3. Note the **Project ID** (Project configuration → General).
4. Create a personal access token: **User settings → Applications → Personal access tokens**.

### 2. GitHub secrets and variables

In the repository: **Settings → Secrets and variables → Actions**.

| Kind | Name | Value |
|---|---|---|
| Secret | `NETLIFY_AUTH_TOKEN` | The Netlify token |
| Secret | `NETLIFY_SITE_ID` | The Netlify project ID |
| Variable | `DEPLOY_TARGET` | `netlify` (without it the site goes to GitHub Pages) |
| Variable | `SITE_URL` | Live address, e.g. `https://www.example.com` |
| Variable | `PREVIEW_URL` | Drafts address, e.g. `https://drafts--your-project.netlify.app` |

Also set `siteUrl` in `content/seo.json`, and `siteUrl` / `previewUrl` in `admin/settings.json` (these show as links on
the dashboard).

Once Netlify works, GitHub Pages is no longer needed. You can switch it off under **Settings → Pages** and make the repository private.

### 3. A GitHub token for each person

Each person who uses the panel needs their own GitHub account with write access to the repository (Settings →
Collaborators), and a fine-grained token:

GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**

- Repository access: **Only select repositories →** this repository.
- Permissions: **Contents: Read and write**, **Actions: Read-only**. Nothing else.
- **Never give Workflows permission**, especially to the SEO analyst.
- Expiry: 90 days or less. Put a reminder in your calendar.

### 4. Panel logins

The token is stored in `admin/vault.json`, encrypted with the person's username and password (AES-GCM, key from
PBKDF2 with 600,000 rounds). Nobody can use it without the password, and the password is never stored.

```
npm run admin:vault add       # asks for username, display name, role, GitHub username, token and password
npm run admin:vault list
npm run admin:vault remove
```

Use a password of at least 14 characters. A long phrase is easiest. Then add the person's **GitHub username** to
`admin/access.json`:

- `admins`: can change everything.
- `seo`: can edit content and SEO, but not the fields and files listed under `adminOnlyFields` / `adminOnlyFiles`
  (site address, Google visibility, hosting, contact details, tracking codes). They can save drafts but cannot publish
  changes to those files.

Commit and push `admin/vault.json` and `admin/access.json`. Logins take effect after the next live deploy.

## Daily use

1. Open `https://your-domain/admin/` and log in.
2. Edit. Errors appear next to the field. **Ctrl+S** saves, **Ctrl+Z** undoes.
3. **Save draft.** The status chip turns into "Preview ready" when the preview is built. Check it on phone and desktop.
4. **Publish** when you are happy.

Notes:
- Changing a page address offers to add 301 redirects from the old address. Say yes unless the page is brand new.
- Photos are resized to 1600 px and saved as WebP. The build makes AVIF and smaller copies. Fill in the alt text in the
  media library once and it is used everywhere, unless a page sets its own.
- Renaming or replacing a photo updates every page that uses it.
- If two people edit the same file at the same time, the second save is stopped and the panel asks to reload. Edits to
  different files are combined automatically.

## Removing someone

1. `npm run admin:vault remove`, and remove them from `admin/access.json`. Commit and push.
2. Remove them as a collaborator on GitHub, and ask them to delete their token (or it expires).

If a password or token may have leaked, revoke the token on GitHub straight away. That makes the vault entry useless.
Then create a new token and run `npm run admin:vault add` again.

## Limits to know

- The login check runs in the browser. Real protection comes from the encrypted token and from GitHub's permissions.
  The admin page is public, but it is useless without a username and password.
- The SEO analyst's limits are enforced by GitHub Actions: changes to admin-only fields or files are put back
  automatically. However, anyone with write access can still edit files through the GitHub website, including the
  workflow itself. Only give write access to people you trust. A hard guarantee needs a paid GitHub organisation with
  rulesets, or a server.
- Netlify credits are counted per live deploy. If they run out, the site stays up, but new publishes wait until the
  next month.

## Testing locally

```
npm run build
node tests/mock-github.js          # or --seo to try the SEO role
```

Open `http://localhost:8790/admin/?api=/mock-api` and log in as `tester` / `correct horse battery staple`. Nothing is
sent to GitHub or Netlify.
