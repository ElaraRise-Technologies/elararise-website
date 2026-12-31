# How to update the ElaraRise website

Make changes **here, in `website-source`**, never in `elararise-website`. `elararise-website` is the finished site that gets uploaded to Azure; the build rewrites it each time.

## The three steps

1. Edit the file you need (see the table).
2. Build. In PowerShell, from the `website-source` folder:
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\build.ps1
   ```
   It ends with `Site check passed`. If it says `PROBLEMS`, fix what it lists and build again.
3. Check the site locally, then upload `elararise-website`. With GitHub, commit and push and Azure publishes by itself. See HOSTING-ON-AZURE.md.

## What to edit

| To change | Edit | Example |
|---|---|---|
| Phone, email, address, CIN, GSTIN, Udyam, DPIIT, PAN, auditors, Tanzania contact | `site.json` | Change `"phone"` and `"phoneLink"` once; every page updates |
| Build version | `site.json` → `"version"` | `"2.5"`, used in versioned asset URLs and reported by the build |
| Add, remove or change a team member | `team.json` | See below |
| Text of a page | `pages\<page>.html` | `pages\pos.html` for the POS page |
| Page title and Google description | First lines of the page file | `title:` and `description:` |
| Page name in Google's page trail, and product name | First lines of the page file | `name:` and, for a product, `product:` |
| Picture shown when a link is shared | `static\share.png` | 1200 x 630 pixels, under 300 KB |
| Date in `security.txt` | `site.json` → `"securityTxtExpires"` | Move it forward once a year, never more than a year ahead |
| Menu or footer links | `layout.html` | Shared by every page |
| Colours, spacing, fonts | `static\styles.css` | The dark theme colours are written twice (device setting and manual choice). Change both; the build stops if they differ |
| Light and dark theme toggle | `layout.html`, `static\theme.js`, end of `static\script.js` | Automatic follows the device; the visitor's choice is kept in their browser only |
| Contact form behaviour | `static\script.js` | |
| Azure addresses and security headers | `static\staticwebapp.config.json` | |
| Turn on online payment of quotes (`/pay`) | `site.json` → `"paymentsApi"` | See "Online payment" below |

### Words in double braces

`{{phone}}`, `{{email}}`, `{{address}}`, `{{legalName}}`, `{{cin}}`, `{{gstin}}`, `{{udyam}}`, `{{dpiit}}`, `{{pan}}`, `{{auditors}}`, `{{tzPhone}}`. In page files these are filled in from `site.json`. Use them instead of typing the details, so a change is made in one place only.

### Team members

The About page shows the team as text only: name, role, a short "about" line and qualification. There are no photos (removed 19 December 2026).

1. Add the person to the right group in `team.json`:
   ```json
   {
     "name": "New Person",
     "role": "Backend Developer",
     "about": "",
     "qualification": "B.Tech CSE, 2024"
   }
   ```
2. Build.
3. To remove someone, delete their entry from `team.json`.

### A new page

Copy an existing page file in `pages\`, change its `title:`, `description:` and `name:` lines and the content, and build. The build adds it to `sitemap.xml` for you. Add a clean address for it in `static\staticwebapp.config.json` (copy one of the `"route"` lines), and a link in `layout.html` if it belongs in the menu or footer.

## Online payment (`/pay`)

`/pay` lets a customer pay a quote or invoice we issued. The browser only talks to the **ElaraRise backend**; the backend holds the payment provider's keys, looks up the exact amount, creates the payment and confirms the result. No key ever goes in these files.

- `"paymentsApi": ""` (empty) means online payment is **closed**: `/pay` says "Online payment opens soon" and gives the phone and email.
- To open it, set `"paymentsApi"` to the backend's address, for example `"https://api.elararise.in/api"`, and build. The build adds that address to the Content-Security-Policy (`connect-src`) for you. It must start with `https://`.
- The backend must allow `https://elararise.in` (CORS) and implement the three calls listed at the top of `static\pay.js`.
- The payment provider sends the customer back to `https://elararise.in/pay/status?order=<reference>`.
- Don't name the payment provider on the site until the agreement is signed and they have given written permission.

## Preview PhonePe sandbox checkout

Keep `site.json` → `paymentsApi` empty for the public build. Use a separate sandbox output folder and an API configured with PhonePe test credentials and a sandbox database.

```bash
preview="$(mktemp -d /tmp/elararise-payments-uat.XXXXXX)"
pwsh -NoProfile -File website-source/build.ps1 -Out "$preview" -SandboxApi http://localhost:5080/api
pwsh -NoProfile -File serve.ps1 -Root "$preview" -Port 8765
```

Run these commands from the repository root. For hosted UAT, use the sandbox API’s HTTPS address and publish the preview to a separate HTTPS UAT hostname. Set the API redirect base and CORS origin to that preview hostname. The checkout and return pages show a sandbox notice. The build rejects a sandbox output folder inside the website repository.

## Building on Linux or macOS

The build needs only PowerShell 7:

```bash
pwsh -NoProfile -File ./build.ps1
```

## What is checked automatically

`build.ps1` runs `check.ps1` at the end, and GitHub runs it on every pull request and again before publishing. A problem stops the site going live. It looks for broken links and missing pages, missing pictures, files loaded from other websites (only Google Fonts is allowed), scripts or styles written inside a page, repeated titles, and a missing or changed security rule. It does not check links to other websites.

## Before every upload

- [ ] Build finished with `Site check passed`.
- [ ] Policies changed? Update the "Effective" date at the top of that policy page, and tell customers by email if the change is important.
- [ ] No partner, bank or provider names or logos without a signed agreement and their written permission.
- [ ] Nothing describes how the product is built (design, code, customers' names or prices), only what it does.
- [ ] Raise `"version"` in `site.json` for each release.
