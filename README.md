# MeritHyre CMS demo

Files for a free, in-browser test of the MeritHyre CMS with WordPress Playground. No hosting needed.

Open: https://playground.wordpress.net/?blueprint-url=https://raw.githubusercontent.com/workwithignatius-prog/merithyre-website/cms-demo/blueprint.json

It installs WordPress and the MeritHyre CMS plugin, imports the website's blog posts and legal pages,
opens the "Edit website" screen (click any text, button or picture on the page to change it) and adds
three logins:

| Login | Password | Role |
|---|---|---|
| admin | password | Administrator (super admin) |
| marketing | marketing-demo | Marketing |
| sales | sales-demo | Sales |

Everything stays in your browser and is lost when the tab is closed, unless you save the site in
Playground. Publishing to the website does not work from the demo; that needs the real setup in
docs/CMS.md on main.

`merithyre-cms.zip` is built by `npm run cms:plugin` on main.
