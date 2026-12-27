# Earnova.ai

A free, global directory of online earning platforms. Visitors can search by country, payout method, skill and experience, use a rule-based finder, and keep a personal dashboard. The owner runs everything from an admin panel.

Built with Next.js, React, TypeScript, Tailwind CSS, Three.js, Motion and PostgreSQL (Supabase, Neon or any other host). No paid API is needed.

## Run it on your computer

You need Node.js 20.9 or newer.

1. Install the packages:

   ```bash
   npm install
   ```

2. Create your settings file:

   ```bash
   cp .env.example .env
   ```

3. Open `.env` and set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (10 characters or more).

4. Start the site, then open http://localhost:3000 and sign in with those details:

   ```bash
   npm run dev
   ```

You do not need a database for this. With `DATABASE_URL` empty, the app creates an embedded one in `.data/` and loads the starter directory. The first page takes a few seconds while that happens.

## Put it online for free

### 1. Create the database (Supabase)

1. Create a free project at supabase.com and choose a database password.
2. Open **Connect** and copy the **Transaction pooler** connection string. Replace the password placeholder in it.
3. Put it in your local `.env` as `DATABASE_URL`, with your admin email and password, then run:

   ```bash
   npm run db:setup
   ```

   This creates the tables, loads the directory and creates your admin account. You can run it again safely.

   If it reports a certificate error, set `DATABASE_SSL_NO_VERIFY=1`. The connection stays encrypted, but the server's identity is not checked.

Neon works the same way: copy its pooled connection string. Row level security is switched on for every table with no public policies, so Supabase's public API cannot read your data. The app connects directly to PostgreSQL.

### 2. Deploy the site (Vercel)

1. Put this folder in a private GitHub repository.
2. On vercel.com choose **Add New > Project** and import it.
3. Add these environment variables:

   | Name | Value |
   | --- | --- |
   | `DATABASE_URL` | The connection string from step 1 |
   | `SITE_URL` | Your address, for example `https://earnova.ai` |
   | `APP_SECRET` | Output of `openssl rand -hex 32` |
   | `CRON_SECRET` | A second random value |

4. Deploy, open `/login`, and finish the list on the admin overview page.

`vercel.json` runs maintenance once a day. Vercel sends `CRON_SECRET` with that request automatically.

**Check the hosting plan before you earn from the site.** Vercel's free Hobby plan is limited to personal, non-commercial use, and advertising or affiliate links count as commercial. Read the current terms and either upgrade or host elsewhere before turning monetization on. Free tiers also have size limits and may pause an idle database.

### Or deploy on Netlify with a free address

1. Create a free PostgreSQL database at Neon and copy its connection string.
2. At Netlify choose **Add new project**, **Import an existing project**, GitHub, then this repository. `netlify.toml` already holds the build settings.
3. Before deploying, add the environment variables `DATABASE_URL`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` (10 or more characters).
4. Deploy. The build creates the tables, loads the directory and creates the admin account. Afterwards remove `ADMIN_PASSWORD`.

Locked out? Set `ADMIN_EMAIL` and a new `ADMIN_PASSWORD`, then deploy again. Each new pair is applied once.

Daily upkeep runs by itself through `netlify/functions/upkeep.mjs`. The free plan has a monthly credit limit and pauses the site when it is used up. Each production deploy uses credits, so group changes together.

### Or deploy on Render with a free address

`render.yaml` sets this up. Render's free database is deleted after about a month, so use a Neon database.

1. Create a free project at neon.com in **Frankfurt** and copy its pooled connection string.
2. Open `https://render.com/deploy?repo=` followed by this repository's address, and sign in.
3. Fill in `DATABASE_URL`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` (10 characters or more), then deploy. The secrets are generated for you.
4. Sign in at `/login`, then delete `ADMIN_PASSWORD` under **Environment**.

The site uses its `onrender.com` address until you set `SITE_URL`. Free services sleep after 15 minutes without visitors, so the next visit is slow. Upkeep runs by itself about once a day while the site is awake. Each push to `main` deploys again and applies new migrations.

### Update a site that is already online

Back up the database, then run this with `DATABASE_URL` set to it **before** you deploy the new version:

```bash
npm run db:setup
```

It applies each file in `db/migrations/` once and keeps your data.

### Other hosts

Any server that runs Node.js works:

```bash
npm ci && npm run build && npm start
```

Put HTTPS in front of it, because sign-in cookies need it. Your proxy should set `X-Real-IP` itself and not pass on the visitor's own value, since rate limits use it. Call `/api/cron` daily with the header `Authorization: Bearer <CRON_SECRET>`.

## Email

Set the `SMTP_*` and `MAIL_FROM` variables to send confirmation and password reset emails. Any SMTP provider works. Without email, open **Admin > Users**, choose a person and create a reset link for them.

Newsletter addresses are collected and can be exported. The app does not send newsletters itself: import the CSV into a mailing service, and include each person's right to unsubscribe.

## How facts are labelled

| Label | Meaning |
| --- | --- |
| Verified | Taken from the platform's own website, with the source saved on the listing |
| Estimated (or "reported") | Comes from another source |
| Unverified | Nobody has confirmed it yet |

The starter data was researched on 23 December 2026. **Facts marked verified were read as search-engine excerpts of official pages, not by opening each page**, because the build environment could not open those sites. Most listings are still unverified. Go through them in **Admin > Links and duplicates**, starting with the platforms you want to promote.

Hourly figures used by the earning filter and the finder are editorial estimates worked out from published rates.

## Daily work

- **Review queue**: visitor suggestions and corrections. Nothing is published without approval.
- **Links and duplicates**: checks links, finds duplicates and lists what needs verifying. A site that refuses robots is reported as "blocks robots", not as broken, and the checker does not try to get around that.
- **Import and export**: CSV or JSON, with a preview. `docs/sample-import.csv` is an example.
- **Monetization**: partner links, offers, sponsors, ads, revenue, influencers and reports. Start with `docs/MONETIZATION.md`.
- **Settings**: site details and maintenance limits.

## Before you launch

- Have someone qualified review the privacy policy, terms and disclosures. They are starting points, not legal advice.
- Fill in the contact email and legal name in **Settings**.
- Read `docs/MONETIZATION.md` before enabling ads, affiliate links or payouts.

## Tests

```bash
npm test
```

`docs/TESTING.md` explains the browser tests and what to check by hand before launch.

`npm run test:3d` checks the globe, the category models and their fallbacks against a running site.

## The 3D design

- Every 3D object has a small still image that shows first. The live version loads afterwards, once the page is idle.
- Live 3D is skipped for visitors who ask for reduced motion or data saving, and on devices with little memory, two processor cores or fewer, or no graphics hardware. They keep the still images, and every feature works the same.
- If the globe runs slowly, it lowers its resolution and then returns to the still image.
- To see live 3D on a device where it is skipped, add `?3d=force` to the address.
- A category uses the model that matches its **icon** name. To change or add a model, edit `components/three/models.ts`, add its name to the list in `components/model.tsx`, then create its still image:

  ```bash
  npm i --no-save playwright && npx playwright install chromium && node scripts/render-3d.mjs
  ```

- Colours are at the top of `app/globals.css`. The 3D colours are in `components/three/kit.ts`.

## Where things are

| Path | Contents |
| --- | --- |
| `app/` | Pages, routes and server actions |
| `components/` | Shared interface parts |
| `components/three/` | The 3D globe, the category models and the shared 3D canvas |
| `public/3d/` | Still images of the models and the map data for the globe |
| `lib/` | Database access, search, finder, security, referrals, maintenance |
| `db/schema.sql` | First database schema |
| `db/migrations/` | Later database changes, applied once each |
| `db/seed/` | Starter directory, countries, categories and guides |
| `docs/` | Monetization, integration, payment, testing and finder guides |

Photos in `public/img` come from Pixabay under the Pixabay Content License. The font is Mona Sans, under the SIL Open Font License. The globe outline comes from Natural Earth, which is public domain. The 3D models are original and generated by the code in `components/three`. Platform names and logos belong to their owners.
