# Hosting elararise.in on Azure

The site is plain HTML, CSS and JavaScript, so it goes on **Azure Static Web Apps**. The **Free** plan is enough: free HTTPS, a custom domain, and a worldwide network. There's no server to run.

The folder to upload is `elararise-website`. It is **built** from the `website-source` folder: make every change there, run `build.ps1`, then upload. See `website-source/HOW-TO-UPDATE.md`. If you use GitHub (Option A), put **both folders** in the repository and set App location to `/elararise-website`. It already contains `staticwebapp.config.json`, which tells Azure to:
- serve the clean addresses (`/pos`, `/payments`, `/vision-ai`, `/documents`, `/online`, `/about`, `/contact`, `/privacy`, `/terms`, `/refund`, `/delivery`, `/grievance`, `/pay`, `/pay/status`),
- show the site's own "Page not found" page,
- send the security headers bank and payment-provider reviewers scan for: a Content-Security-Policy, HSTS (HTTPS only), anti-framing, no-sniff, a referrer policy, and a permissions policy that turns off camera, microphone and location.

It also contains `robots.txt` and `sitemap.xml` for Google. Both use the main address **https://elararise.in** (without www, decided 19 December 2026); `www.elararise.in` forwards to it.

---

## Before you start

1. **Have the lawyer or CA read the five policy pages:** Privacy, Terms, Refunds, Delivery and Grievance. Every "to decide" item is now filled in with the Directors' choices: no refund on a started period, 7-day hardware returns, refunds within 7 working days, and 1 day / 7 days delivery.
2. **Delete the empty `src` folder** inside `elararise-website` (`layout.html`, `partials/cta.html`, `assets/favicon.svg`, all 0 bytes). The site doesn't use it.
3. Have these ready:
   - an Azure account with a subscription (https://portal.azure.com),
   - access to the DNS settings of **elararise.in** at your domain registrar.

---

## Option A: Through GitHub (recommended)

Each time you change a file and push it to GitHub, the live site updates within about a minute.

### 1. Put the site on GitHub
1. Create a free account at https://github.com if you don't have one.
2. Click **New repository**. Name it `elararise-website` and choose **Private**.
3. On the new repository page, click **uploading an existing file**.
4. Drag in **both folders**, `elararise-website` (the built site) and `website-source` (what you edit), so the repository keeps every version. Leave out the empty `src` folder.
5. Click **Commit changes**.

### 2. Create the Static Web App
1. In the Azure portal, search for **Static Web Apps** and click **Create**.
2. Fill in the **Basics** tab:

   | Field | Value |
   |---|---|
   | Subscription | your subscription |
   | Resource group | **Create new** → `rg-elararise-website` |
   | Name | `elararise-website` |
   | Plan type | **Free** |
   | Region | **East Asia** (the pages themselves are served from locations worldwide; this only sets where Azure keeps the app's settings) |
   | Source | **GitHub** → **Sign in with GitHub** and allow access |
   | Organization / Repository / Branch | your account / `elararise-website` / `main` |

3. Under **Build details**:

   | Field | Value |
   |---|---|
   | Build presets | **Custom** |
   | App location | `/elararise-website` |
   | Api location | *(leave empty)* |
   | Output location | *(leave empty)* |

4. Click **Review + create**, then **Create**.
5. Azure adds a workflow file to your repository and runs it. To watch it, open the repository's **Actions** tab on GitHub and wait for the green tick (1–2 minutes).
6. In the Azure portal, open the Static Web App. The **Overview** page shows a **URL** like `https://<random-name>.azurestaticapps.net`. Open it and check every page.

### 3. Updating the site later
Edit a file on GitHub (pencil icon) or upload a new version, then **Commit**. The site redeploys by itself.

---

## Option B: Upload from this PC (no GitHub)

This option needs **Node.js** (LTS), which isn't installed on this PC yet. Install it from https://nodejs.org, then:

1. Follow step 2 above, but set **Source** to **Other**. You don't need build details.
2. When it's created, open the Static Web App → **Overview** → **Manage deployment token**, and copy the token. Keep it secret: anyone with it can replace your site.
3. In PowerShell, run:

```powershell
npm install -g @azure/static-web-apps-cli
```

```powershell
cd "<path to>\elararise-website"
```

```powershell
swa deploy . --env production --deployment-token <paste-token-here>
```

Run the same `swa deploy` command again whenever you change the site.

---

## Connect elararise.in

Do this once the `azurestaticapps.net` address works.

> **Careful:** your email (info@ and privacy@elararise.in) depends on the domain's **MX** and **TXT** records. Only **add** the records below; don't delete or change the existing MX/SPF records.

### www.elararise.in
1. In the Static Web App, go to **Custom domains** → **+ Add** → **Custom domain on other DNS**.
2. Enter `www.elararise.in` and click **Next**. Azure shows a **CNAME** value: your `…azurestaticapps.net` address.
3. At your registrar's DNS page, add:

   | Type | Host / Name | Value | TTL |
   |---|---|---|---|
   | CNAME | `www` | `<random-name>.azurestaticapps.net` | 1 hour |

4. Back in Azure, click **Add**. Validation usually takes a few minutes but can take up to 48 hours. Azure then issues the HTTPS certificate itself.

### elararise.in (without www)
1. **Custom domains** → **+ Add** → enter `elararise.in`. Choose **TXT** as the validation type.
2. Azure shows a TXT code. At your registrar, add:

   | Type | Host / Name | Value |
   |---|---|---|
   | TXT | `@` (or blank) | the code Azure shows |

3. When the domain shows **Validated**, point it at the site. Use whichever your registrar supports:
   - an **ALIAS**, **ANAME** or flattened **CNAME** record for `@` → `<random-name>.azurestaticapps.net` (Cloudflare and Azure DNS support this; many Indian registrars don't), **or**
   - If your registrar supports neither, ask before changing the main address: `elararise.in` is the main address, so it must point at the site itself, not forward.
4. In **Custom domains**, choose `elararise.in` and click **Set default**. Azure then redirects `www.elararise.in` to it.

---

## Final checks before telling payment companies

- [ ] `https://www.elararise.in` and `https://elararise.in` both open with a padlock.
- [ ] `/pos`, `/payments`, `/vision-ai`, `/documents`, `/online`, `/about`, `/contact` open.
- [ ] `/privacy`, `/terms`, `/refund`, `/delivery`, `/grievance` open.
- [ ] `/pay` opens. Until the backend is live it says "Online payment opens soon".
- [ ] A wrong address, for example `/abc`, shows the ElaraRise "Page not found" page.
- [ ] Every page footer shows the legal name, registered address, CIN, GSTIN and Udyam number, and links to all five policies.
- [ ] Security headers pass: test the address at https://securityheaders.com (aim for grade A).
- [ ] Email to info@elararise.in still arrives after the DNS changes.

---

## Applying to HDFC Bank, Pine Labs, PhonePe and Meta (WhatsApp)

Reviewers compare the website with your documents, so make sure each item matches **exactly**.

| They check | Where it is on the site | Must match |
|---|---|---|
| Legal name | Footer of every page; About → Company details | GST, PAN and MCA: **ElaraRise Technologies Private Limited** |
| Registered address | Footer; Contact; About | GST certificate: D. No. 26-2-809, Chandra Mouli Nagar 11th Street, Vedayapalem, Nellore 524004 |
| CIN, GSTIN, Udyam | Footer; About | Certificates |
| Phone and email that work | Footer; Contact | Answer +91 86962 24499 and info@elararise.in during the review |
| What you sell | Home, POS, Payments, Vision AI, Documents | Your application form's "business description" |
| Your role in payments | `/payments#partners` | Say **"technology provider / billing software partner"** in every form. Never "aggregator" or "gateway". |
| Privacy, Terms, Refund, Delivery | Footer links on every page | Paste these exact links into the forms |
| Grievance officer | `/grievance` | The person who will actually answer (now: Shaik Nagoor) |

**Meta Business verification (for the WhatsApp Business Platform):**
1. In Meta Business Manager, the legal name, address and phone must be exactly as in the footer.
2. Verify the domain `elararise.in`. Meta gives you a DNS TXT record: add it at your registrar, next to the Azure records.
3. Use an email address on the domain (for example info@elararise.in), not Gmail, for the business account.
4. The privacy policy URL to give Meta is `https://elararise.in/privacy`. Section 4 already covers WhatsApp opt-in and opt-out.

**Before you add anything to the site later:**
- **Pricing.** The site gives prices on request. Banks registering you as a *technology partner* rarely need a price list. If one asks for a merchant account (to collect your own subscriptions online), you will need a public pricing page first.
- **Analytics, Meta Pixel or Google Ads tags.** Update section 11 of the Privacy Policy *before* adding them, and add a cookie-consent banner.
- **Bank or provider logos and names.** Show them only after a signed agreement and with their written permission.
- **Social media links.** Add them to the footer once the Instagram and Facebook pages exist.

## Cost

The Free plan costs nothing: 100 GB bandwidth a month and 2 custom domains, which is plenty for this site. You only pay if you move to the Standard plan (about US$9 a month per app), which you don't need for a company site.
