# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

"Mốc Đèo Cón · Sổ quán": a point-of-sale app for a family restaurant. One Windows or Linux/Pi machine runs the Node server; phones and tablets on the same LAN use it through the browser. UI text, server error messages and release notes are in Vietnamese.

## Commands

Requires Node.js >= 24 (uses `node:sqlite` and runs `.ts` files directly through type stripping).

```sh
npm ci
npm run build            # bundles into outputs/Moc_Deo_Con_v<VERSION>/
npm test                 # runs every test file in sequence; needs a build first
npm run build:exe        # outputs/MocDeoCon.exe; Windows + Node 24 only, after build
npm run db:generate      # new migration in drizzle/ after editing db/schema.ts
npm run release:bundle   # writes outputs/moc-deo-con-update.json from the build
node tests/domain.test.mjs   # run a single test file
```

- Tests are plain scripts using `node:assert`, with no test runner. A new test file must be added to the `test` script in `package.json`.
- `local-api`, `security` and `upgrade` tests start the **built** server from `outputs/`, and `exe.test.mjs` runs the built exe, so rebuild first or they test stale output. The other tests run from source.
- `exe.test.mjs` skips itself when the exe is missing; `MOC_REQUIRE_EXE=1` turns that into a failure. `MOC_NODE_EXE` points `build:exe` at a Node 24 `node.exe` when the installed Node is another version.
- There is no linter, `tsconfig.json` or type-check step; esbuild only strips types.
- There is no dev server or watch mode. To run the app: build, then `node outputs/Moc_Deo_Con_v<VERSION>/bootstrap.mjs` and open http://localhost:8099. `PORT` and `MOC_DATA_DIR` override the port and data directory; by default `data/` is created inside the build output folder.

## Architecture

The layout looks like Next.js on Cloudflare (`app/page.tsx`, `app/api/data/route.ts`, `cloudflare:workers`), but this repo contains only the local edition; the cloud deployment config is deliberately not here. `local/build.mjs` uses esbuild to produce:

- `public/app.js` and `app.css` from `local/entry.tsx`, which mounts `app/page.tsx` as a client-only SPA.
- `api.mjs` from `app/api/data/route.ts`, with `cloudflare:workers` aliased to `local/cloudflare-local.ts`, a shim implementing the used part of the D1 API (`prepare/bind/first/all/run/batch`) over `node:sqlite`.
- Copies of `local/server.mjs` (HTTP server, daily backups), and `updater.mjs`, plus a bundled `bootstrap.mjs`. `schema.sql` is copied only because installed updaters require it.

`local/build-exe.mjs` wraps that output in `MocDeoCon.exe`, a Node single executable. `data/` always stays outside it.

`lib/connector*` and `lib/utils.ts` are not imported by the local build, and some of their dependencies are not in `package.json`. The cloud edition is no longer used, so D1 compatibility is not required.

### State and write path

- All business logic is in `lib/domain.ts`: `apply(state, action, user)` is a reducer over the whole `State` that checks permissions, validates and mutates. The client also imports helpers from this file.
- The client sends every mutation as `POST /api/data` with `{id, type, ...}`. `route.ts` handles setup, login, logout, password and user actions itself and passes everything else to `apply`. Successful mutations return the new filtered state; the client also polls `GET /api/data` every 6 seconds.
- Existing persistence is a document store, not relational tables: each entity is one JSON row in `store`, keyed `<collection>:<id>`. The `shop` row holds settings, the order sequence and the global `revision`. A new top-level collection in `State` must also be added to `collections` in `route.ts`, or it will not be saved.
- Concurrency is optimistic at two levels: `save()` compares the global `revision` and writes other rows only if its `writeToken` won (otherwise 409), and orders carry a `version` that actions must match.
- Actions are idempotent: `apply` ignores an action `id` already in `state.requests`, and the client reuses the id when retrying after a network failure.
- Orders snapshot names, prices and shop details so later menu or settings changes do not alter old bills. Money is integer VND. Business days use the `Asia/Ho_Chi_Minh` time zone.

- **Versions up to 0.2.2 delete `store` rows whose collection they do not know, and drop unknown fields when an item or table is edited.** Because a rollback can bring them back, new data goes in its own SQL tables, not in `store`.

### Inventory

- `lib/inventory.ts` holds the rules (pure functions producing a `Plan`), `db/inventory.ts` the Drizzle queries. Drizzle runs through its `sqlite-proxy` driver over the shim in `local/cloudflare-local.ts`; writes are turned into statements and join the same batch as `save()`, which stops if another device saved first.
- Kinds: `RAW_MATERIAL` lives only in `products`; `RETAIL` and `DISH` are menu items in `store` with an optional `products` row for stock settings. No row means a dish without a recipe, which takes no stock.
- Quantities are integers in the base unit. `inventory_transactions` is append-only and must always add up to `stock_balances`; mistakes are fixed by a reversal document.
- Barcodes (`lib/barcode.ts`) belong to `RETAIL` goods. Manufacturer codes are kept as they are, UPC-A is stored with a leading zero, and codes starting with `20` are made in the shop.
- Stock leaves at checkout, including unpaid debt, once per order (unique index). Stock may go negative by design.

### Tables

- An open order holds its main table in `tableId` and joined ones in `tables`; use `orderAt()` / `tableIds()` instead of comparing `tableId`. `tableName` is the label of all of them, and `line.tableId` is the table that ordered the line, which a split uses.
- The code printed on a table is a random token in the SQL table `table_qr` (`db/tables.ts`). `scanTable` in `route.ts` turns it into `openTable` or `joinTable`, and only for a signed-in user, never for `counterUser()`. Tokens are sent only to users with `manageTables`.
- `components/live-scan.tsx` reads codes from the camera: `BarcodeDetector` when the browser has it, otherwise jsQR (QR only, so iPhones get no product barcodes). A photo is the fallback. The camera app can also open `/scan?table=<token>`.

### Sizes of a dish

- `lib/sizes.ts`; stored in `item_details.sizes`, never on the item. The first size's price is copied to `item.price`, and a customer's agreed price covers that size only.
- An order line keeps `sizeId`, `portion` (percent of the recipe) and a `name` that already includes the size, so bills and kitchen tickets need nothing extra. Another size is always a new line id, otherwise the kitchen would not be told.
- Camera barcodes: only the framed area counts, the check digit must fit, and several looks must agree before a code is used.

### HTTPS on the LAN

- Browsers allow the camera only on secure pages, so `server.mjs` also listens on `PORT + 344` (8443; `MOC_HTTPS_PORT` overrides) with the same handler. A failure there must never stop http. The switch is `data/certs/https.json`, on by default.
- `local/certificates.ts` (bundled into `api.mjs`) writes X.509 by hand because Node cannot. The root certificate is limited to private addresses and is kept forever: replacing it means reinstalling it on every phone. The server certificate is reissued when the address changes. Private keys are never served.
- `/chung-chi` is the guide and `/chung-chi.crt` the root certificate, both without signing in. On an http page `preferSecure()` moves to https before the app starts, only if the device already trusts it. The session cookie is shared, so it cannot be `Secure`.

### Paying, devices and printing

- An unpaid order stays `status: 'open'`; `order.billing` says whether it waits for the cashier or has a provisional bill. Changing it must not bump `version`, or a phone editing the same order would be refused. `prints`/`printSign` count provisional bills with different content; the bill's barcode (`billBarcode`, EAN-13 starting with `29`) carries that count so an outdated sheet is recognised.
- `route.ts` decides from the connection whether a request comes from the counter computer. `checkout`, `printBill` and `debt` need that, an admin, or the `cashier` permission. `viaQr` and `atCounter` on an action are set by the server; values from the client are removed.
- The page has two dialog layers: `modal` for forms and `pay` above it for checkout and bills, so scanning a bill never destroys a half-filled form. Unsaved orders are kept per table in `parked`.
- Clients poll with `?tag=`; `stampOf()` must cover everything `view()` returns that can change without a new `revision` (print jobs, `item_details`).
- Kitchen tickets: `lib/kitchen.ts` compares lines with `line.sent`, `print_jobs` rows are saved in the same batch as the order, and `local/kitchen-printer.ts` sends them over TCP as pictures drawn by `lib/escpos.ts` with the generated `lib/kitchen-font.ts` (`local/make-kitchen-font.mjs`).
- Library pictures are SVGs in `lib/food-icons.ts`, stored as `icon:<key>` where a photo has its file name, and shown through `photoUrl()`. Never rename or remove a published key.
- Item pictures are files in `data/uploads/items`; the name and the kitchen flag are in `item_details`, not on the item.

### Styles

- Screen sizes are in `rem` with `html{font-size:130%}`; phones (up to 700px) keep px spacing, and 701-1170px uses 110%. Media queries stay in px.
- Anything printed (`.bill`, `.label`, `@media print`) stays in px/mm so the root size never changes the paper; the on-screen preview is enlarged with `zoom` under `@media screen`. Lucide icons are scaled by their `width` attribute at the end of `inventory.css`, except inside `.bill`; a new icon size must be added to that list.

### Migrations

`db/schema.ts` is the Drizzle schema; `drizzle/` SQL and `drizzle/meta/` are both committed. The build embeds them in `api.mjs`, and `local/migrate.ts` applies them at startup: it marks `0000` as done for pre-0.3.0 databases, makes a verified backup, then runs everything pending in one transaction. Never edit a released migration (its hash is checked), and keep migrations additive so that older versions still work after a rollback.

### Permissions

`lib/permissions.ts` defines the per-staff permissions; admins bypass them. Requests from the server's own computer (`lib/local.ts`) without a session act as `counterUser()` (sell, checkout, move tables) unless `settings.salesLogin` is true; `visible()` limits that user to open orders and today's, without phone numbers. Enforcement is server-side in two places: the `gates` map and checks in `apply`, and `visible()`, which filters what each user receives. Hiding something in the UI is not enough, and new sensitive fields in `State` must be handled in `visible()`.

### Updates and rollback

- `local/supervisor.mjs` is shared by `bootstrap.mjs` (Linux/Pi, `.bat`) and `launcher.mjs` (the exe). It forks the `server.mjs` selected by `active.json` (the root folder or `.versions/<x.y.z>`), restarts it after an update, and rolls back to the previous version if it exits or sends no `ready` message within 20 seconds (5 minutes once it reports `migrating`).
- `server.mjs` takes the port **before** importing `api.mjs`, so a second copy never touches the database. It then reports `already-running` or `port-busy`, followed by `ready` because supervisors up to 0.2.2 would otherwise roll back.
- The exe holds a named pipe per install folder as its single-instance lock, unpacks its embedded version into `.versions/` unless the installed one is newer, and asks before creating a new shop.
- The exe is marked as a windowed program, so it has no console: messages are dialogs and output goes to `data/nhat-ky.txt`. `MOC_CONSOLE=1` prints instead; tests rely on it. The owner stops the server through `/api/host`.
- `updater.mjs` downloads the bundle from GitHub Releases, checks each file's SHA-256, backs up the database and installs into `.versions/`. It refuses to install while orders are open.
- Installed copies accept a bundle only if its files exactly match the `FILES` list in **their own** `updater.mjs`. Adding or removing a bundled file (that list and `paths` in `local/package-release.mjs`) therefore breaks online updates from existing installs.
- Online updates do not replace the root `bootstrap.mjs`, nor `MocDeoCon.exe`, so existing installs keep running their original supervisor.
- JSON data from older versions is upgraded when read, in `read()` in `route.ts`.

## Releasing

Set the same version in `lib/version.ts` and `package.json`, and update `local/release-notes.md`, which becomes the GitHub Release text. Pushing a tag `vX.Y.Z` that matches `VERSION` makes GitHub Actions build and test on Windows and Linux, then publish `MocDeoCon.exe`, the Linux/Pi ZIP and the update bundle. An already published release is not overwritten.

Never commit or overwrite `data/` (the shop's live SQLite database and backups) or `.versions/`.
