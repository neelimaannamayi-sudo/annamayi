# Deploying Annamayi

Annamayi is a Next.js app with a MySQL database. It needs a server that runs **Node.js** all the time
(GoDaddy Node.js Hosting, a VPS, or a cPanel Node.js app) plus **MySQL 8 or MariaDB 10.6+**.

> **Not a fit as-is:** plain shared hosting that only runs PHP, and Vercel/Netlify. Those don't keep files that
> kitchens upload (product photos are saved on disk in `public/assets/uploads/`). Vercel works only after photos move to S3 / Cloudflare R2.

## GoDaddy Node.js Hosting (zip upload)

The zip has `package.json` at its top level (no wrapping folder) and no `node_modules`, which is what GoDaddy expects.
GoDaddy runs `npm install`, `npm run build` and `npm start`. `npm start` also creates or upgrades the database tables
by itself, so you don't need a terminal.

1. **Database.** In your GoDaddy app, open **Database** (or create a MySQL database in cPanel) and note the
   host, port, database name, username and password.
2. **Upload.** Node.js Hosting → your app → **Upload ZIP** → choose `annamayi-deploy.zip` → **Deploy**.
   Upload the zip itself. Don't unzip and re-zip the folder, and don't zip the project folder from your PC (that adds `node_modules`, `.next` and `.env.local`).
3. **Environment variables / secrets** (app **Settings**). Add:

   | Name | Value |
   | --- | --- |
   | `DATABASE_URL` | `mysql://USER:PASSWORD@HOST:3306/DBNAME`. Or add `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` separately, which avoids escaping special characters in the password |
   | `ADMIN_EMAIL` | your admin login email |
   | `ADMIN_PASSWORD` | a strong password, used the first time only to create the admin |
   | `SEED_SAMPLE` | `1` to add the 10 sample kitchens and products, `0` for an empty shop |
   | `SAMPLE_BRAND_PASSWORD` | password for the sample kitchen logins (only if `SEED_SAMPLE=1`) |
   | `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | optional; needs a redeploy to take effect, because it's built into the pages |

   Then redeploy (or restart) so the app picks them up. `PORT` is set by GoDaddy; don't add it.
4. **Check the Runtime Logs.** A good start shows `✓ Tables ready`, then `[start] Starting Annamayi on port …`.
   If it says MySQL refused the password, or couldn't reach MySQL, fix the database values and redeploy.
5. Open the preview URL, sign in at `/admin/login`, then select **Publish Now** and connect your domain.

**"Site health check failed"?** GoDaddy opens your site's home page after starting it. The site now answers within
a couple of seconds even when the database isn't connected. In that case it shows a page saying *"The shop can't reach its
database yet"*, with the reason and an error code. Then:
- Keep **root path** in General settings empty (or `/`). The site runs at the root, not under something like /blog.
- Open the preview URL: if you see the database page, fix the `DB_*` / `DATABASE_URL` values it points to and redeploy.
- `https://your-site/api/health` shows `{"ok":true,"db":"ok"}` when everything is connected, or the database error code.
- If it still fails, open **Runtime Logs**. Look for `[start] Starting Annamayi on port …` and anything after it.
  If that line is missing, the build failed; the error is just above.

**Product photos** are saved in `public/assets/uploads`, the folder GoDaddy keeps between deployments.

**Moving your PC's data:** export from your PC (`mysqldump -u root -p annamayi > annamayi.sql`) and import it in
GoDaddy's database panel (Import) before the first deploy. Admin and kitchen logins and orders then come across as they are.

---

## GoDaddy cPanel hosting ("Setup Node.js App")

This zip already contains the built site (`.next` folder), so cPanel only needs to install packages and start `server.js`.

1. **Clear the old upload.** In File Manager, delete `public_html/annamayi`, and any `index.html`, `default.html` or
   "coming soon" page in `public_html` (that is the GoDaddy placeholder page).
2. **Upload outside public_html.** In File Manager open your home folder (`/home/<you>`), create a folder `annamayi`,
   upload `annamayi-deploy.zip` into it and **Extract**. `package.json` and `server.js` must be directly inside `annamayi`.
3. **Database.** cPanel → **MySQL Databases**: create a database and a user (cPanel adds a prefix, e.g. `ab12cd_annamayi`),
   then **Add User To Database** with **ALL PRIVILEGES**. The host is `localhost`.
4. **Create the app.** cPanel → **Setup Node.js App** → **Create Application**:
   - Node.js version: **22.x** (the highest 22 offered)
   - Application mode: **Production**
   - Application root: `annamayi`
   - Application URL: `annamayi.com`, with the path box **empty**
   - Application startup file: `server.js`
   - Environment variables: `DB_HOST`=`localhost`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` (with the prefix), `ADMIN_EMAIL`,
     `ADMIN_PASSWORD`, `SEED_SAMPLE` (`1` = sample kitchens, `0` = empty shop)
   - **Create**.
5. **Install.** On the app's page click **Run NPM Install** and wait for it to finish (a few minutes), then **Restart**.
6. Open `https://annamayi.com`. You should see the shop, or a page saying what's wrong with the database settings.
   `https://annamayi.com/api/health` shows `"db":"ok"` when all is well. Errors are in `annamayi/stderr.log`.
7. **HTTPS:** cPanel → **SSL/TLS Status** → **Run AutoSSL**, so the padlock shows and sign-in works.

If Node.js 22 isn't in the version list, ask GoDaddy support to enable it, or use GoDaddy Node.js Hosting / a VPS instead.

---

## Other hosts (VPS, cPanel Node.js app)

## 1. Server requirements

- Node.js **22.9 or newer** (22 LTS recommended): `node -v`
- MySQL 8 / MariaDB 10.6+
- About 1 GB RAM (2 GB is comfortable for building)
- A domain pointed at the server, and HTTPS (sign-in cookies are marked *secure* in production, so **sign-in only works over https://**)

## 2. Create the database

```sql
CREATE DATABASE annamayi CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'annamayi'@'localhost' IDENTIFIED BY 'choose-a-strong-password';
GRANT ALL PRIVILEGES ON annamayi.* TO 'annamayi'@'localhost';
FLUSH PRIVILEGES;
```

Using a hosted MySQL (Hostinger, PlanetScale-compatible MySQL, AWS RDS…)? Create the database in its panel and use the host it gives you.

## 3. Upload and configure

```bash
mkdir -p /var/www/annamayi && unzip annamayi-deploy.zip -d /var/www/annamayi
cd /var/www/annamayi
cp .env.example .env.local
nano .env.local
```

In `.env.local` set at least:

| Setting | Example | Notes |
| --- | --- | --- |
| `DATABASE_URL` | `mysql://annamayi:PASSWORD@localhost:3306/annamayi` | Avoid `#`, `@`, `/` in the password, or URL-encode them |
| `ADMIN_EMAIL` | `admin@yourdomain.in` | Admin login created by setup |
| `ADMIN_PASSWORD` | a strong password | Leave blank to have one generated and printed once |
| `SEED_SAMPLE` | `0` | `0` = start with an empty shop; `1` = add the 10 sample kitchens and their products |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | | Optional. Restrict the key to `https://yourdomain.in/*`. **Rebuild** after changing it |
| `DTDC_API_KEY`, `DTDC_CUSTOMER_CODE` | | DTDC booking and labels. Without them checkout still prices DTDC delivery, but kitchens can't book pickups |
| `DTDC_TRACK_USER` / `DTDC_TRACK_PASSWORD`, or `DTDC_TRACK_TOKEN` | | Live DTDC tracking on the Orders and account pages. Without them kitchens get a link to DTDC's tracking page |
| `DTDC_RATES`, `DTDC_COD`, `DTDC_SERVICE_TYPE`, `DTDC_COMMODITY_ID`, `DTDC_SANDBOX`, `DTDC_BOX_CM` | | Your DTDC rate card and contract details (see `.env.example`). Remove `DTDC_SANDBOX` for live |
| `BORZO_API_TOKEN`, `BORZO_SANDBOX` | | Optional, same-day riders for fresh food. Without them the site uses estimates |

## 4. Install, set up the database, build

```bash
npm ci                 # installs exact versions from package-lock.json
npm run build
npm run db:setup       # optional: npm start also does this. Creates tables + admin (and sample data if SEED_SAMPLE=1).
```

`db:setup` prints the admin password once if you left `ADMIN_PASSWORD` blank. Save it.
Database upgrades in future versions run automatically when the site starts.

**Moving your current data instead of starting fresh?** On your PC export the database
(`mysqldump -u root -p annamayi > annamayi.sql`), import it on the server (`mysql -u annamayi -p annamayi < annamayi.sql`),
then start the site. Product photos from this zip are in `public/assets/uploads`.

## 5. Start it and keep it running

```bash
npm install -g pm2
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup            # run the command it prints, so the site restarts after a reboot
```

The site now listens on port 3000 (or `PORT`). Check with `curl -I http://localhost:3000`. Logs: `pm2 logs annamayi`.

## 6. Domain and HTTPS (Nginx)

`/etc/nginx/sites-available/annamayi`:

```nginx
server {
    server_name yourdomain.in www.yourdomain.in;
    client_max_body_size 8m;            # product photos up to 4 MB

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/annamayi /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d yourdomain.in -d www.yourdomain.in     # free HTTPS certificate
```

**Hostinger / cPanel "Node.js app" hosting:** set the application root to this folder, the startup file to
`node_modules/next/dist/bin/next` with argument `start`, add the `.env.local` values as environment variables,
then run `npm ci`, `npm run db:setup` and `npm run build` from the panel's terminal and restart the app.

## 7. Before you open to customers

- [ ] Sign in at `/admin/login` and change nothing else until the admin login works over https
- [ ] Remove the default reviews: **Admin → Reviews → Remove all default reviews**
- [ ] If you seeded sample kitchens, suspend or delete them in **Admin → All kitchens**
- [ ] Set up a real payment gateway (checkout currently records the order with the chosen method but takes no money)
- [ ] Back up the database daily, e.g. a cron job with `mysqldump`, and back up the `uploads/` folder

## Updating the site later

```bash
cd /var/www/annamayi
# copy the new files over (keep .env.local and public/assets/uploads/)
npm ci && npm run build && pm2 restart annamayi
```
