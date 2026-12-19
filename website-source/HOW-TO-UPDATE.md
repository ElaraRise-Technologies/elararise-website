# How to update the ElaraRise website

Make changes **here, in `website-source`**, never in `elararise-website`. `elararise-website` is the finished site that gets uploaded to Azure; the build rewrites it each time.

## The three steps

1. Edit the file you need (see the table).
2. Build. In PowerShell, from the `website-source` folder:
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\build.ps1
   ```
   It ends with `Built version …`. If it says `PROBLEMS`, fix what it lists and build again.
3. Check the site locally, then upload `elararise-website`. With GitHub, commit and push and Azure publishes by itself. See HOSTING-ON-AZURE.md.

## What to edit

| To change | Edit | Example |
|---|---|---|
| Phone, email, address, CIN, GSTIN, Udyam, Tanzania contact | `site.json` | Change `"phone"` and `"phoneLink"` once; every page updates |
| Website version shown in the footer | `site.json` → `"version"` | `"2.2"`; the "updated" date is set by the build |
| Add, remove or change a team member | `team.json` + their photo in `photos\` | See below |
| Text of a page | `pages\<page>.html` | `pages\pos.html` for the POS page |
| Page title and Google description | First two lines of the page file | `title:` and `description:` |
| Menu or footer links | `layout.html` | Shared by every page |
| Colours, spacing, fonts | `static\styles.css` | |
| Contact form behaviour | `static\script.js` | |
| Azure addresses and security headers | `static\staticwebapp.config.json` | |
| Turn on online payment of quotes (`/pay`) | `site.json` → `"paymentsApi"` | See "Online payment" below |

### Words in double braces

`{{phone}}`, `{{email}}`, `{{address}}`, `{{legalName}}`, `{{cin}}`, `{{gstin}}`, `{{udyam}}`, `{{tzContact}}`, `{{tzPhone}}`. In page files these are filled in from `site.json`. Use them instead of typing the details, so a change is made in one place only.

### Team members

1. Put a clear head-and-shoulders photo in `photos\`, for example `new-person.jpg`, plain background, at least 500 × 500 pixels.
2. Add the person to the right group in `team.json`:
   ```json
   {
     "name": "New Person",
     "photo": "new-person.jpg",
     "role": "Backend Developer",
     "about": "",
     "qualification": "B.Tech CSE, 2024"
   }
   ```
3. Build. The build crops every photo to the same square, so all the cards match.
   If a face sits too high or low, add `"face": [x, y, width]` with the pixel position of the centre between the eyes and the ear-to-ear width in the original photo, as the other entries show.
4. To remove someone, delete their entry from `team.json`. Their photo can stay in `photos\`.

### A new page

Copy an existing page file in `pages\`, change its `title:` and `description:` lines and the content, and build. The build adds it to `sitemap.xml` for you. Add a clean address for it in `static\staticwebapp.config.json` (copy one of the `"route"` lines), and a link in `layout.html` if it belongs in the menu or footer.

## Online payment (`/pay`)

`/pay` lets a customer pay a quote or invoice we issued. The browser only talks to the **ElaraRise backend**; the backend holds the payment provider's keys, looks up the exact amount, creates the payment and confirms the result. No key ever goes in these files.

- `"paymentsApi": ""` (empty) means online payment is **closed**: `/pay` says "Online payment opens soon" and gives the phone and email.
- To open it, set `"paymentsApi"` to the backend's address, for example `"https://api.elararise.in/api"`, and build. The build adds that address to the Content-Security-Policy (`connect-src`) for you. It must start with `https://`.
- The backend must allow `https://www.elararise.in` (CORS) and implement the three calls listed at the top of `static\pay.js`.
- The payment provider sends the customer back to `https://www.elararise.in/pay/status?order=<reference>`.
- Don't name the payment provider on the site until the agreement is signed and they have given written permission.

## Building on Linux or macOS

The build uses Windows GDI+ to crop team photos. Where that is missing, it uses `tools/crop-photo.py` instead (needs Python 3 and `pip install pillow`):

```bash
pwsh -NoProfile -File ./build.ps1
```

## Before every upload

- [ ] Build finished without `PROBLEMS`.
- [ ] Policies changed? Update the "Effective" date at the top of that policy page, and tell customers by email if the change is important.
- [ ] No partner, bank or provider names or logos without a signed agreement and their written permission.
- [ ] Nothing describes how the product is built (design, code, customers' names or prices), only what it does.
- [ ] Raise `"version"` in `site.json` so you can tell which version is live (it shows at the bottom of every page).
