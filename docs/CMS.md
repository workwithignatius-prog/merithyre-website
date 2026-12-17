# MeritHyre CMS (WordPress)

The team edits the website in WordPress at **cms.merithyre.ai**. When someone publishes, GitHub
rebuilds merithyre.ai and uploads it to Bluehost. The live site is plain files, so it stays fast
and there is nothing extra to pay for.

```
 WordPress (cms.merithyre.ai)  ──publish──▶  GitHub Actions "Deploy"  ──FTPS──▶  Bluehost public_html
   posts, pages, Website,                      1. download content              (merithyre.ai)
   Pricing, Testimonials                       2. build the site
                                               3. upload
                                               4. save a content snapshot in git
```

## What the team can edit

| In WordPress | On the website |
|---|---|
| **Posts** | The blog: title, text, pictures, tables, category, cover image (Featured image), excerpt, and "Search and sharing" (title and description in Google). Scheduled posts go live on their own. |
| **Pages** > Privacy Policy, Terms of Service | The legal pages, with the summary under the title and the "Last updated" date. |
| **Website** | Site description, phone, email, office address, social links, the scrolling announcement bar, and the lead pop-up (on or off, timing, title, text, button, ticks, thank-you message). |
| **Pricing** | Free trial credit and what it includes, Starter, Growth and Scale (prices, users, features, badge), Enterprise, add-ons and pricing FAQs. The recruiter slider and "from $…" copy follow. |
| **Testimonials** | The customer quotes. |

Page layouts and the remaining page copy (home page sections, solution pages, About, Contact)
are still in the code; they are the next step.

## Roles

| Role | Can |
|---|---|
| **Administrator** (super admin) | Everything, including adding team members (Users > Add New) and choosing their role. |
| **Marketing** | Write, edit and publish any post or page; Website, Pricing and Testimonials; "Publish website now". |
| **Sales** | Write blog drafts and **Submit for Review** (Marketing or an Administrator publishes them); edit Pricing and Testimonials. |

## Everyday use

- **Write a post:** Posts > Add New. Set a Featured image (the cover), pick a category, fill in
  "Search and sharing", then Publish. merithyre.ai shows it about 3 to 5 minutes later.
- **Change a price or the announcement bar:** Pricing or Website, change it, **Save and publish**.
- **Nothing changed on the site?** Dashboard > "Your website" shows the last update. If it says
  something is missing (for example a plan without a price), fix it and save again: the site
  keeps the previous version until the content is complete.
- **Preview a draft:** the editor's Preview shows the text and pictures in WordPress's own theme,
  not the site design.

## One-time setup

Do these in order. Steps 1 to 7 do not touch the live merithyre.ai: until Bluehost is connected
in step 8, every publish goes to the test address
**https://workwithignatius-prog.github.io/merithyre-website/** (GitHub Pages, hidden from Google),
so the team can try everything first.

### 1. Make the CMS address (Bluehost)

1. Bluehost > **Domains** (or cPanel > **Domains**) > **Create a subdomain**: `cms.merithyre.ai`.
2. Document root: a folder **outside** `public_html`, for example `/home/<account>/cms.merithyre.ai`.
   (If Bluehost only offers `public_html/cms`, that works too.)
3. Turn on the free SSL certificate for `cms.merithyre.ai` (Bluehost > Security > SSL), so the
   address opens with https.

### 2. Install WordPress on it

Bluehost > **Websites** > **Add site** > WordPress (or cPanel > Softaculous > WordPress), on
`https://cms.merithyre.ai`. This is a new, empty WordPress, separate from the current site.
Pick a strong administrator password.

### 3. Add the two plugins

In the new WordPress, **Plugins > Add New Plugin**:

1. Search **Secure Custom Fields** (by WordPress.org), **Install**, **Activate**.
2. **Upload Plugin** > choose `merithyre-cms.zip` > **Install** > **Activate**.
   Get the zip from GitHub: **Actions** > the latest **CI** run > *Artifacts* > `merithyre-cms-plugin`
   (it is zipped once more by GitHub: unzip that and upload `merithyre-cms.zip`),
   or run `npm run cms:plugin` and use `dist/merithyre-cms.zip`.

Then **Settings > Permalinks** > **Post name** > Save.

### 4. Import the current content

**Tools > Import website content** > **Import content**. In about a minute it copies all blog
posts (with categories, covers, pictures and SEO fields) and both legal pages. The Website,
Pricing and Testimonials screens are already filled in with today's content.

### 5. Add the team

**Users > Add New User**: name, work email, role **Marketing** or **Sales**, *Send the new user
an email* > **Add New User**. They set their own password from the email.

### 6. Connect WordPress to GitHub

1. GitHub > your avatar > **Settings** > **Developer settings** > **Personal access tokens** >
   **Fine-grained tokens** > **Generate new token**.
   - Name: `MeritHyre CMS`. Expiration: 1 year (set a reminder to renew).
   - Resource owner: the account or organization that owns the website repository.
   - Repository access: **Only select repositories** > the website repository.
   - Permissions > Repository permissions > **Actions: Read and write**. Nothing else.
   - **Generate token** and copy it.
2. WordPress > **Settings > Website publishing**:
   - Repository: `owner/name` of the website repository.
   - Token: paste it.
   - Website address: `https://workwithignatius-prog.github.io/merithyre-website` while testing
     (you change it to `https://merithyre.ai` in step 8). "View" links in WordPress go here.
   - **Save settings**.

### 7. Tell GitHub where WordPress is, and test

GitHub > the website repository > **Settings** > **Secrets and variables** > **Actions** >
**Variables** tab > **New repository variable**: name `WORDPRESS_URL`, value `https://cms.merithyre.ai`.

Then test:

1. In WordPress, change something small (for example the announcement bar under **Website**)
   and **Save and publish**.
2. GitHub > **Actions** shows a **Deploy** run. When it is green, wait about one more minute and
   open https://workwithignatius-prog.github.io/merithyre-website/ to see the change.
3. Try a new blog post, a draft from a Sales login sent for review, and a price change.

Notes while testing: the test address has `/merithyre-website/` in every link, which is expected.
The contact form and pop-up send real leads to Zoho CRM. Running the preview from a code branch
(`npm run deploy:pages`) replaces the test site until the next publish.

### 8. Go live on merithyre.ai

The current merithyre.ai is the old WordPress in `public_html`. Do these in one sitting, and ask
the team not to publish until you are done: once GitHub has the Bluehost login, every publish
uploads to merithyre.ai.

1. **Back up the old site**: Bluehost > Backups (or download `public_html` and export its database).
2. **Give GitHub the Bluehost login.** Same page as step 7, **Secrets** tab > **New repository
   secret** (from Bluehost cPanel > **FTP Accounts**; create an FTP account limited to
   `public_html` if you can):

   | Name | Value |
   |---|---|
   | `FTP_SERVER` | The FTP server name Bluehost shows (for example your server's hostname) |
   | `FTP_USERNAME` | The FTP user, for example `deploy@merithyre.ai` |
   | `FTP_PASSWORD` | Its password |

   Only if the site's folder is not `public_html`: **Variables** tab > `FTP_REMOTE_DIR` = that folder.
3. **Point WordPress at the real site:** **Settings > Website publishing** > Website address
   `https://merithyre.ai` > **Save settings** (not "Save and publish").
4. **Move the old WordPress out of the way:** in cPanel **File Manager**, select everything in
   `public_html` and move it into a new folder `old-site-backup` **outside** `public_html`.
5. GitHub > **Actions** > **Deploy** > **Run workflow**. About 5 minutes later the new site is live.
6. Check merithyre.ai, then publish a small test change in WordPress and watch it appear.

Uploads use FTP over TLS. If the run fails with a certificate error, use the server hostname
Bluehost shows instead of `ftp.merithyre.ai`, or add the variable `FTP_VERIFY_TLS` = `false`.
If SSH is on for the account you can add `FTP_PROTOCOL` = `sftp` instead.

Every later publish runs on its own. The test address stays up with the last test version; to
remove it, GitHub > **Settings** > **Pages** > **Unpublish site**.

## How it works (for developers)

- `wordpress/merithyre-cms/` is the plugin: roles (`includes/roles.php`), the edit screens
  (`includes/fields.php`, Secure Custom Fields), the export at `/wp-json/merithyre/v1/export`
  (`includes/export.php`), the GitHub trigger (`includes/publish.php`), headless mode
  (`includes/headless.php`) and the one-click import (`includes/starter.php`).
- `npm run cms:plugin` packs it into `dist/merithyre-cms.zip` with today's content for the import.
- `npm run cms:fetch` (with `WORDPRESS_URL` set) writes `src/content/cms.json`,
  `src/content/blog/posts.json`, `src/content/legal.json` and `public/cms-media/`. Without
  `WORDPRESS_URL` it does nothing and the site builds from the snapshot in git.
- `.github/workflows/ci.yml` checks every branch and pull request and attaches the plugin zip.
  `deploy.yml` publishes; `scheduled-posts.yml` wakes WordPress hourly so scheduled posts go
  out on time.
- Backups: every deploy commits the content snapshot (text, settings and pictures) to `main`, so
  git history has every published version. Drafts, users and media that are not used anywhere
  live only in WordPress: keep Bluehost's backups on for `cms.merithyre.ai`.
- GitHub Actions is free for public repositories. A private repository gets 2,000 free minutes a
  month; a deploy takes about 4 to 6 minutes and the hourly scheduled-post check about 1, so
  reduce that schedule (for example to every 3 hours) if minutes run short.
