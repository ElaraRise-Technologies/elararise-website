# ElaraRise website: handover to developers

Version 2.6 uses a simpler layout and clearer product, company and contact copy. The main address is `elararise.in`. The About page includes the company history, operating principles and a text-only team directory. POS, Payments, Vision AI and Documents are marked "Launching 2027" with a pilot list; ElaraRise Online is "Coming 2028". Remove those labels in `website-source/pages/` when each product goes live, and raise the version. Plain HTML, CSS and JavaScript. The interim host is GitHub Pages. The build also includes routing and header configuration for Azure Static Web Apps.

## What you are getting

| Folder or file | What it is |
|---|---|
| `elararise-website/` | The built site. This is what Azure serves. **Don't edit it by hand**: the build overwrites it. |
| `website-source/` | What you edit: `site.json` (company details), `team.json` (team, text only), `pages/`, `layout.html`, `static/`. Run `build.ps1` after any change. See `website-source/HOW-TO-UPDATE.md`. |
| `serve.ps1` | Local preview on http://localhost:8765, with clean URLs and the same security headers Azure sends (except HSTS). |
| `HOSTING-ON-AZURE.md` | Step-by-step Azure setup, DNS, and the checklist for bank and Meta applications. |

## Hosting now: GitHub Pages (interim)

Until the Azure Static Web App exists, `.github/workflows/pages.yml` publishes `elararise-website/` to GitHub Pages at `https://elararise.in` on every push to `main` that changes it. GitHub Pages cannot send the security headers in `staticwebapp.config.json`, so the security-headers check below only passes on Azure.

## Hosting steps

1. **Delete `elararise-website/src/`.** It holds three empty files that aren't part of the site.
2. Create a private GitHub repository with both `elararise-website/` and `website-source/`.
3. Create an Azure Static Web App: **Free** plan, Build preset **Custom**, App location `/elararise-website`, Api and Output location empty.
4. Add the custom domains `www.elararise.in` (CNAME) and `elararise.in` (TXT validation, then an ALIAS, ANAME or flattened CNAME record; not forwarding, because it is the main address). Make `elararise.in` (without www) the main address and send `www` to it: `sitemap.xml`, `robots.txt` and the canonical tag all use `https://elararise.in` (decided 19 December 2026).
5. **Don't touch the MX records**, so company email keeps working.

## Check after it's live

- [ ] All 15 addresses return 200: `/`, `/pos`, `/payments`, `/vision-ai`, `/documents`, `/online`, `/about`, `/contact`, `/privacy`, `/terms`, `/refund`, `/delivery`, `/grievance`, `/pay`, `/pay/status`.
- [ ] `/anything-wrong` shows the ElaraRise 404 page with status 404.
- [ ] https://securityheaders.com gives grade A. The headers are in `static/staticwebapp.config.json`.
- [ ] The browser console shows no Content-Security-Policy errors. This was tested locally with the same policy, and none appeared.
- [ ] Submit `https://elararise.in/sitemap.xml` in Google Search Console.

## Must be true before banks or Meta review the site

- [ ] **info@** and **privacy@elararise.in** are read every working day. Reviewers write to them. (There is no careers@: job enquiries go to info@ with "Careers" in the subject.)
- [ ] **+91 86962 24499** is answered during support hours (Mon–Fri 9–6, Sat 9–1 IST).
- [ ] The Privacy Policy says customer data is **stored in India**. Confirm that the Azure region for the products (not this website) is an India region, or tell us to change the sentence.
- [ ] No bank or payment-provider names or logos are added until there is a signed agreement and written permission.
- [ ] Analytics, Meta Pixel and Google tags: none. If any are added later, update Privacy section 11 and the CSP first, and add a consent banner.

## Pay a quote (`/pay`)

Customers pay a quote or invoice we issued, by UPI, card or net banking. The site stays static: `/pay` calls the ElaraRise backend (`site.json` → `"paymentsApi"`), which keeps the payment keys, checks the amount and confirms the result. While `"paymentsApi"` is empty the page says "Online payment opens soon". See `website-source/HOW-TO-UPDATE.md` → "Online payment".

## Rules for future changes

- Change details in `site.json`, never page by page.
- Describe what the products do, never how they're built (no architecture, code, customer names or prices).
- Raise `"version"` in `site.json` for every release.
