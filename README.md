# Zillion Software website

Zero-dependency Node site. Run `node server.js`, then open http://localhost:4000 (set `PORT` to change). Restart the server after editing `server.js`; HTML, CSS, JS and data edits show on refresh.

## Where things live
| What | File |
|---|---|
| Company text, phone numbers, WhatsApp, email | `data/site.json` |
| Products, features, FAQs, status, links | `data/products.json` (or edit in `/admin`) |
| Customer reviews shown on the site | Supabase, project `zenfit`, table `website_reviews`: tick `approved` to publish, untick to take down. Reviews added by hand: `/admin` > Reviews (`data/reviews.json`). Connection: `reviews_api` in `data/site.json` (public key only; never put a secret key there) |
| 3D models on the home page | `src/scene3d.js`; after a change run `npm install` once, then `npm run build:3d` |
| Premium look (colours, type, layout; loaded last and overrides the rest, not used on /admin) | `public/luxe.css` |
| Text sizes and spacing for the whole site | `public/size.css` |
| Scroll motion, 3D stage and review styles | `public/motion.css`, `public/motion.js` |
| Section colours and cards (all mixed from the theme) | `public/surfaces.css` |
| Turning 3D ring of product screens | `public/showcase.js`, `public/showcase.css` |
| Enquiries, waiting reviews and waitlist sign-ups | `data/submissions/*.json` (also visible in `/admin`) |
| Pages | `public/*.html` (home, products, product, about, contact, privacy, terms, 404) |

## Admin
`/admin` uses HTTP Basic auth (any username). Set your own password with the `ADMIN_PASSWORD` environment variable. Without it, a random one is saved in `data/.admin-password` and printed at startup.

## Notifications for new leads
Every enquiry and waitlist sign-up is printed to the server log. To also get it in Slack, Discord, Zapier, Make or similar, set `NOTIFY_WEBHOOK_URL` to the webhook address. The server posts JSON `{ "text": "...", "content": "..." }`.

## Backups
On start and every 24 hours the `data/` folder is copied to `backups/<timestamp>/` (the admin password file is left out). The newest 14 are kept. Copy `backups/` somewhere off the server too.

## Before going public
- [ ] Set each product's status and its app/demo/download/docs links in `/admin`.
- [ ] Set a strong `ADMIN_PASSWORD`.
- [ ] Serve the site over HTTPS (host or reverse proxy with a certificate); sitemap and canonical links use the host name of the request.
- [ ] Have the Privacy Policy and Terms reviewed by a lawyer.
- [ ] Add real product screenshots to `public/assets/products/<slug>/` and list them in `screenshots` in `products.json`.
- [ ] Collect real customer reviews (home page form or `/admin` > Reviews). Never publish invented ones.
- [ ] Add case studies and pricing guidance when you have them.
