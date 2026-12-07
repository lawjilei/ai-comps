# Passcode access

This Node.js service serves the landing page and all four existing workspaces from the repository. It checks the current session and passcode permissions before returning workspace HTML or project records. The Changes feed only returns entries for granted workspaces. The Projects grant includes the campus catalog and its cross-sector summaries, while each standalone comp dashboard requires its own grant.

## Run locally

Use Node.js 24 or newer. The service uses the built-in SQLite module and needs no package installation.

```sh
export ACCESS_DB="$HOME/.local/share/hlj-comps/access.sqlite"
export ACCESS_ORIGIN="http://127.0.0.1:3000"
export ACCESS_DEV=1
node access/owner.mjs --generate
node access/server.mjs
```

Save the generated owner passphrase in a password manager. Open `http://127.0.0.1:3000/admin/` to sign in as owner. Recipients use `/login`. The owner passphrase and each recipient passcode are shown once when generated. Re-running the owner command replaces the owner passphrase and signs out existing owner sessions. To use your own passphrase, pipe it from a secret manager to `node access/owner.mjs --stdin`.

In the console, give each recipient a label, check the workspaces they can use, and optionally set the last valid date in UTC. Save changes to apply new permissions and end prior sessions. Revocation also ends active sessions. Use a separate passcode per recipient for meaningful activity attribution.

## Deploy the private instance

Run `node access/server.mjs` from this checkout on a Node host with a persistent disk. Set `ACCESS_DB` to a file on that disk outside the checkout, and set `ACCESS_ORIGIN` to the external HTTPS origin without a trailing slash. Initialize the owner with the same database path as the server. Run under a dedicated account with exclusive disk access. Back up SQLite using a consistent SQLite backup, or copy the database while the service is stopped. `HOST` defaults to `127.0.0.1` and `PORT` defaults to `3000`.

Terminate HTTPS at a reverse proxy on that origin and forward it to the Node listener. Preserve `Origin` and browser fetch metadata headers. Use the origin root, as the login, console, and dashboard routes are rooted at `/`. Proxy caching should honor `Cache-Control: private, no-store`. The service issues HTTPS-only, HTTP-only session cookies in this mode, rejects cross-origin form submissions, and rate-limits sign-in attempts.

GitHub Pages cannot run the Node service. A private release uses the protected URL and keeps future private datasets in private storage or a private repository. Existing public Pages and public git history remain accessible separately.

### Activity and location

A successful top-level workspace load counts as one visit, including a refresh. Background research requests, denied requests, owner activity, and prefetches are excluded. Passcode sessions last up to seven days, and owner sessions last up to eight hours. The owner console shows 90 days of per-passcode counts and visit history, with timestamps in UTC.

By default the console reports a masked network prefix, IPv4 /24 or IPv6 /64. For approximate city, region, and country, configure the front proxy to supply IP geolocation, and set `ACCESS_TRUSTED_PROXY` to the directly connected proxy's IP. The proxy must remove viewer-supplied values for `X-Access-Client-IP`, `X-Access-City`, `X-Access-Region`, and `X-Access-Country` before setting them from its own verified connection metadata. Only forward location fields that the proxy can verify. Leave the Node port private. Without trusted geo headers, place appears as “Unavailable”. The ledger stores neither exact IP addresses nor coordinates. Location is approximate, especially with VPNs and corporate networks.

## Verify

```sh
node --test tests/passcode-access.test.mjs tests/project-capacity*.test.cjs
node scripts/verify-project-records.cjs
```

## Managed Sites deployment

The Worker build reuses the Node service routes and stores passcodes, sessions, rate limits, and visit history in D1. To package it, run `node access/build-sites.mjs <site-project-id> <output-directory>`. The generated artifact serves dashboard files through the access check. Keep the artifact and source in private hosting storage when adding nonpublic data.

Set `ACCESS_ORIGIN` to the published HTTPS origin. An initially empty database accepts owner setup at `/admin/setup` only when the submitted one-time key matches the SHA-256 digest supplied in the `ACCESS_BOOTSTRAP_SHA256` runtime secret. Generate that key from 32 cryptographically random bytes encoded as base64url and provide it to the owner through a private channel. The first successful setup consumes the key by creating the sole owner record. Later requests redirect to owner sign-in.

Run `node --test tests/passcode-sites.test.mjs` to test the packaged worker and shared SQLite queries. The managed deployment uses Cloudflare's request metadata for network and approximate location when available.
