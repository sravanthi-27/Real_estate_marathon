# Real Estate Marathon - Next.js + Supabase

Full website (Home, About, Sponsors, Expo, Merchandise, Why Participate, Contact) + 6-step registration, runner login/profile dashboard, payment and confirmation pass.

## 1. Run locally (copy-paste)
```bash
npm install
cp .env.example .env.local      # then fill in the values (step 2)
npm run images                  # creates image folders + checklist
npm run optimize-images         # generates compressed WebP delivery copies
npm run dev                     # http://localhost:3000
```

## 2. Supabase setup
1. Create a project at supabase.com.
2. Dashboard -> SQL Editor -> paste all of `supabase/schema.sql` -> Run (creates/updates tables, bib-number function, private storage bucket). Rerun it when upgrading an existing database to add runner profiles.
3. Dashboard -> Project Settings -> API: copy **Project URL** and **service_role key** into `.env.local`:
```
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
```
The service-role key stays on the server only (never prefix it with NEXT_PUBLIC_). Row Level Security is ON with no public policies, so all data access goes through the API routes.

## 3. Payments
- `PAYMENT_PROVIDER=demo`: no real money, auto-approves. Use only in development or non-production preview environments.
- `PAYMENT_PROVIDER=razorpay`: set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`. In the Razorpay dashboard add webhook `https://YOUR-DOMAIN/api/payments/webhook` (event: `payment.captured`).
- Production defaults to Razorpay and rejects the demo provider; configure Razorpay credentials before accepting registrations.
- Card / bank details are entered on the gateway, never in our forms.
- Test the Razorpay flow with test keys before going live (it was not run against a live gateway here).

## 4. Project structure
```
supabase/schema.sql          database schema (run once)
scripts/setup-images.mjs     creates image folders + public/images/IMAGES.md
scripts/optimize-images.mjs  generates compressed WebP copies for site images
src/
  app/                       routes: /, /about, /sponsors, /expo, /merchandise,
                             /why-participate, /contact, /register, /register/confirmation, /login, /profile
    api/                     profiles, registrations, uploads, payments (create/verify/webhook), enquiries, newsletter
  components/
    ui/ (+ form/)            Button, Img, Icon, Select, DatePicker, FileUpload ...
    layout/                  Navbar, Footer
    shared/                  PageHero, StatsBand, EnquiryForm, CtaStrip ... (reused on every page)
    home/ about/ sponsors/ expo/ merchandise/ why/ contact/    page-specific components
    register/ (+ steps/)     wizard, 6 steps, stepper, confirmation
    login/ profile           runner login and registration dashboard
  config/                    site.js (event/contact), images.js (ALL image paths), registration.js (options)
  data/                      page text content (edit text here, not in components)
  lib/                       validation (zod, shared client+server), pricing, api client, utils
  server/                    supabase client, http helpers, rate limit, payment providers, services/
  styles/styles.css          ALL colors, fonts, font sizes, spacing
```
Flow: component -> `lib/api/client` -> `app/api/*` route -> `server/services/*` -> Supabase.

## 5. Images
Every page has its own folder: `public/images/home`, `about`, `sponsors`, `expo`, `merchandise`, `why-participate`, `contact`, `register`, `common`.
Open `public/images/IMAGES.md` for the exact file names. Until a file exists a placeholder shows. To rename, edit `src/config/images.js`, then run `npm run images`.

## 6. Things to edit before launch (placeholders)
- Event date: `NEXT_PUBLIC_EVENT_DATE` in `.env.local`; venue/contact/socials in `src/config/site.js`
- Registration price: `/admin/settings`; `src/lib/pricing.js` provides fallback defaults (Rs 99 flat family pass, 5 members included, Rs 99 per extra member)
- Category start times / waves: `src/config/registration.js`
- Sponsorship and merchandise prices, sponsor names, communities, leaderboard numbers: `src/data/*.js`
- Colors / fonts: `src/styles/styles.css`

## 7. Where data lands in Supabase
| Table | Contents |
|---|---|
| profiles, profile_sessions | runner accounts (scrypt password hashes) and hashed, expiring login sessions |
| registrations, family_members | participants, bib numbers (assigned on payment), linked to runner profiles |
| payments | gateway orders and status |
| enquiries | contact, sponsor, expo stall, volunteer, community, kit sponsor, corporate kit, merchandise orders (`type` column) |
| newsletter_subscribers | footer signups |
| Storage `registration-docs` (private) | photo, ID proof, medical certificate |

## 8. Not included yet
- Merchandise online payment (orders are sent as requests)

## 9. Super Admin setup
Run the additive Supabase files:
```bash
# Supabase SQL Editor:
# 1. run supabase/schema.sql
# 2. run supabase/admin.sql
# 3. run supabase/rate-limit.sql
```

Configure the server-only admin credentials in `.env.local`:
```env
ADMIN_ENCRYPTION_KEY=<unique random 32-byte secret>
CRON_SECRET=<long random secret>
ADMIN_ALLOWED_ORIGINS=https://YOUR-DOMAIN
MAIL_PROVIDER=resend
RESEND_API_KEY=<resend api key>
SENDGRID_API_KEY=
MAIL_FROM="Real Estate Marathon <noreply@YOUR-DOMAIN>"
```
Use either `MAIL_PROVIDER=resend` with `RESEND_API_KEY`, or `MAIL_PROVIDER=sendgrid` with `SENDGRID_API_KEY`. Leave `MAIL_PROVIDER` unset to make delivery a no-op. Both providers use `MAIL_FROM`. Generate unique secrets; for example:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```
Set `ADMIN_ALLOWED_ORIGINS` to a comma-separated list of trusted origins only when admin requests genuinely use a different origin; entries must be origins without paths. Same-host Origin/Host validation remains enabled. Production rate limits use the existing Supabase database; run `supabase/rate-limit.sql` once in the SQL Editor. Local development continues to use an in-memory limiter.

Create the first Super Admin (the script prompts for credentials; `ADMIN_EMAIL` and `ADMIN_PASSWORD` can also be supplied in the environment):
```bash
npm run create-super-admin
# or set ADMIN_EMAIL and ADMIN_PASSWORD in the shell first
```
The command loads `.env` and `.env.local` from the project root; shell environment variables take precedence. It uses Node's `--env-file-if-exists` option (Node.js 22.9+).

Admin routes:
```text
/admin/login
/admin
/admin/registrations
/admin/payments
/admin/enquiries
/admin/newsletter
/admin/checkin
/admin/exports
/admin/settings
/admin/users
/admin/audit
/admin/account
/admin/forbidden
```

Admin roles:
- `super_admin`: all admin capabilities, including user management, event settings, refunds, manual payment confirmation, audit, and runner-data deletion. TOTP setup is mandatory.
- `admin`: registration/payment viewing and reconciliation, enquiries, newsletter, exports, and check-in. No user management, settings, refunds, or manual payment confirmation.
- `volunteer`: check-in only; contact details are masked.

Admin API routes are under `/api/admin/*`. Phase 7 adds/uses:
```text
POST /api/admin/registrations/[id]/resend
POST /api/admin/registrations/[id]/anonymise
POST /api/admin/registrations/[id]/receipt
GET  /api/cron/delete-id-proofs
```
The cleanup cron requires `Authorization: Bearer CRON_SECRET`. Payment webhooks remain at `/api/payments/webhook`; public registration, enquiry, newsletter, upload, and payment POST routes are rate-limited.

## 10. Operations
- Pending-registration expiry runs every 5 minutes and stale-payment reconciliation every 15 minutes through `.github/workflows/application-crons.yml`. Configure GitHub repository secrets `APP_BASE_URL` (the production site's `https://` origin) and `CRON_SECRET` (the same value configured in Vercel). GitHub Actions may delay scheduled runs during high load; the workflow can also be run manually from the Actions tab.
- Vercel Cron deletes expired ID proofs daily at 02:00 UTC in batches (up to 5,000 per run). The default retention is 90 days after the event day and is configurable in `/admin/settings`; the event date plus one day and the configured retention period determines eligibility. If the cron reports `hasMore: true`, remaining proofs are handled by later daily runs.
- Refund bib numbers remain reserved to prevent reuse.
- Super Admin **Delete runner data** anonymises runner and family PII and removes photos and ID proofs from Storage while retaining payments and bib numbers.
- Confirmation, cancellation, and refund emails use branded templates through Resend or SendGrid. Mail delivery failures do not undo payment or registration changes; the registration drawer reports resend failures. With no provider configured, sending is a no-op.
- Server error logs are structured and include a request ID; they omit runner PII and raw provider/error messages.
- Run `npm test` for unit tests and `npm run build` before deployment.
- See `docs/admin-qa.md` for the manual QA checklist.
