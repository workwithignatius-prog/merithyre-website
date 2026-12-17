# MeritHyre CMS (WordPress)

The team edits the website in WordPress at **cms.merithyre.ai**. When someone publishes, GitHub
rebuilds merithyre.ai and uploads it to Bluehost. The live site is plain files, so it stays fast
and there is nothing extra to pay for.

```
 WordPress (cms.merithyre.ai)  ──publish──▶  GitHub Actions "Deploy"  ──FTPS──▶  Bluehost public_html
   "Edit website" (click and type),            1. download content              (merithyre.ai)
   blog posts, legal pages                     2. build the site
                                               3. upload
                                               4. save a content snapshot in git
```

## Editing the website: click and type

Log in and click **Edit website** (top of the left menu). The real website opens inside
WordPress, looking exactly as visitors see it.

1. **Pick a page** from the menu at the top (Home, Pricing, Free trial, the four solution
   pages, About, Contact, Blog). You can also click a link on the page to go there.
2. **Change text:** click any heading, sentence or number and type. Press **Enter** to finish
   (or just click somewhere else), **Esc** to cancel. In headings, put stars around words to give
   them the hand-drawn highlight (`*a human.*`); **Shift + Enter** starts a new line.
3. **Change a button or link:** click it, change the words and where it goes, **Done**.
4. **Change a picture:** click it and choose a new one from the Media Library.
5. **Lists** (stats, cards, plans, FAQs, quotes, steps, menu links): point at an item and use the
   small toolbar to **move it**, **copy** it (adds one more just like it), see its **Details**, or
   **delete** it.
6. Everything saves by itself as a draft ("Saved. Not on the website yet."). **Undo** / **Redo**
   are in the top bar (or Ctrl+Z / Ctrl+Shift+Z).
7. Use **Computer / Tablet / Phone** to check how the page looks on each screen.
8. When you are happy, click **Publish**. The website updates about 3 to 5 minutes later, for
   every page you changed.

Other buttons in the top bar:

- **Site settings:** phone, email, office address, social links, the announcement bar and the
  lead pop-up.
- **Page settings:** how the page shows up in Google and when shared (title and description).
- **More > History and restore:** every publish is kept (the last 50). Pick one to go back to it,
  or throw away the draft and start again from what is live.
- **More > Blog posts / Legal pages / How to edit / View the website.**

Colours, fonts and page layouts stay as designed, so nothing can be broken by accident: the
editor only changes words, links, pictures and list items.

**Blog posts** are written in **Posts > Add New** as usual: title, text, pictures, a category, a
**Featured image** (the cover) and the **Search and sharing** box (title and description for
Google, with a character counter). Scheduled posts go live on their own.
**Legal pages:** Pages > Privacy Policy or Terms of Service.

## Roles

| Role | Can |
|---|---|
| **Administrator** (super admin) | Everything, including adding team members (Users > Add New) and choosing their role. |
| **Marketing** | Edit every page in **Edit website** and publish; write, edit and publish any post or legal page. |
| **Sales** | In **Edit website**, change prices, plans, pricing FAQs and customer quotes (Marketing publishes them). Write blog drafts and **Submit for Review**. |

## Good to know

- **Nothing changed on the site?** Dashboard > "Your website" shows the last update. If it says
  something is missing (for example a plan without a price), fix it and publish again: the site
  keeps the previous version until the content is complete.
- Two people editing the same page at once: the last change to each piece of text wins. Agree who
  publishes.
- New pages or a new section layout need a developer; everything inside the existing sections can
  be changed in the editor.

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

### 3. Add the plugin

In the new WordPress, **Plugins > Add New Plugin** > **Upload Plugin** > choose
`merithyre-cms.zip` > **Install** > **Activate**. It is the only plugin needed.
Get the zip from GitHub: **Actions** > the latest **CI** run > *Artifacts* > `merithyre-cms-plugin`
(it is zipped once more by GitHub: unzip that and upload `merithyre-cms.zip`),
or run `npm run cms:plugin` and use `dist/merithyre-cms.zip`.

Then **Settings > Permalinks** > **Post name** > Save.

### 4. Import the current content

**Tools > Import website content** > **Import content**. In about a minute it copies all blog
posts (with categories, covers, pictures and SEO fields) and both legal pages. **Edit website**
already shows today's website.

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

1. In WordPress, **Edit website**, change something small (for example a heading on the home
   page) and **Publish**.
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
   `https://merithyre.ai` > **Save settings** (not "Save and publish the website now").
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

- All website copy lives in `src/content/cms.json`. Components read it with the helpers in
  `src/components/cms/editable.tsx` (`<Text path="pages.home.hero.title" rich />`, `link()`,
  `items()`), which also add the `data-mh*` markers. A missing path fails the build.
- In the "Edit website" screen the site loads in a frame with `?mh-edit`; only then
  `src/components/cms/edit-runtime.ts` loads and turns the markers into click-to-edit
  fields. It only talks to the WordPress origins in `NEXT_PUBLIC_CMS_ORIGINS` (built from
  `WORDPRESS_URL` and `CMS_ORIGINS` in `next.config.ts`).
- `wordpress/merithyre-cms/` is the plugin: roles (`includes/roles.php`), the content store with
  draft, live and history plus its REST routes (`includes/content.php`), the "Edit website"
  screen (`includes/editor.php`, `assets/editor.js`, `assets/editor.css`), the "Search and
  sharing" box (`includes/seo.php`), the export at `/wp-json/merithyre/v1/export`
  (`includes/export.php`), the GitHub trigger (`includes/publish.php`), headless mode
  (`includes/headless.php`) and the one-click import (`includes/starter.php`).
- New copy: add it to `cms.json` and render it with the helpers. The plugin's defaults come from
  `cms.json` when the zip is built, and WordPress fills new keys into the saved content, so the
  team sees new sections after the plugin is updated.
- `npm run cms:plugin` packs it into `dist/merithyre-cms.zip` with today's content for the import.
- `npm run cms:fetch` (with `WORDPRESS_URL` set) merges the published content over
  `src/content/cms.json` and writes it,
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
