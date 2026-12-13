# Anil Estates website (anilestates.in)

Modern, mobile-first site for Anil Estates, Visakhapatnam. Plain HTML, CSS and JavaScript, with no build step. Pages: Home, Projects, About, Careers, Login, Contact Us, Plan a Visit.

## Files
| File | Purpose |
|---|---|
| `index.html` | The whole site (HTML + CSS + JS) |
| `404.html` | Page-not-found screen |
| `.htaccess` | HTTPS redirect, compression, caching, security headers (Hostinger/Apache) |
| `robots.txt`, `sitemap.xml` | Google/SEO |
| `.gitignore` | Files Git should skip |

## Deploy (Hostinger)
1. Put all these files in the **root** of the repo `anil346701/anilestates` (replace the old `index.html`).
2. Commit and push to the branch Hostinger deploys from.
3. Hostinger pulls through the deploy webhook. Open https://anilestates.in and hard-refresh (Ctrl+Shift+R).
4. Submit `https://anilestates.in/sitemap.xml` in Google Search Console.

## Edit content (all inside `index.html`, in the `<script>` at the bottom)
- **Projects:** the `P` array. Each row is `[name, area, type, price, gradient, members-only(1/0), emoji, badge]`. Type is Plots, Villas, Apartments or Commercial.
- **YouTube autoplay:** put video IDs in `var VIDEOS=[]`. For `https://youtu.be/AbC123xyz90` use `["AbC123xyz90"]`. Videos play muted (browser rule) and loop.
- **Locations:** the `AREAS` array and the map pins in `MP`.
- **Reviews:** the `R` array.
- **Phone / WhatsApp:** search for `8978954154` and replace it everywhere.

## Important before going live
1. **All projects, prices and areas are sample data.** Replace them with real ones.
2. **Login is front-end only.** Accounts disappear on refresh, and "members only" projects can still be read in the page source. To make it secure you need a backend (Firebase Auth or Supabase) with mobile OTP. This is Phase 2.
3. **Careers, Contact and Reviews forms don't send anything yet.** Connect Formspree, Google Forms or a Google Sheet. The Plan a Visit form already works through WhatsApp.
4. **Replace the drawn artwork with real photos.** Save them as compressed `.webp` files in an `images/` folder.

## Phase 2 ideas
Google Sheet as the project database, real photo galleries, OTP login, WhatsApp chat button, Google Business profile link.
