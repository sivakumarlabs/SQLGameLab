# Hosting on Cloudflare

SQLGameLab is a folder of static files on Cloudflare's free plan. Two Workers deploy from GitHub:

| Branch | Worker | Address |
| --- | --- | --- |
| `staging` | `sqlgamelab-staging` | https://staging.sqlgamelab.com (hidden from search) |
| `main` | `sqlgamelab-production` | https://sqlgamelab.com |

`develop` and feature branches are not deployed; GitHub Actions checks them.

## Releasing

1. Merge feature pull requests into `develop`.
2. Open a pull request from `develop` into `staging` and merge it. Test on staging.sqlgamelab.com.
3. Open a pull request from `staging` into `main` and merge it. sqlgamelab.com updates.

Use merge commits, not squash, for steps 2 and 3, so the branches keep a shared history.

To undo a bad release, open the Worker in Cloudflare, go to **Deployments** and roll back to the
previous version. Then revert the change in Git, or the next push deploys it again.

## Cost

- [Requests for static files are free and unlimited](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/),
  and storing them costs nothing. There is no Worker script, so nothing is metered per request.
- The free plan includes [3,000 build minutes a month](https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/).
- Stay on the Workers Free plan. Don't enable Workers Paid, R2, Images, Argo or other add-ons.
- Each file must be [under 25 MiB](https://developers.cloudflare.com/workers/platform/limits/).
  The largest today is `pglite.wasm`, about 9 MiB.

## First-time setup

Do staging first. A branch needs `web/wrangler.jsonc` before its Worker can build.

1. Promote `develop` to `staging`.
2. In [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages), select
   **Create application**, then **GitHub**. Give Cloudflare access to the `sqlgamelab` repository
   only, and select it.
3. Enter the staging settings below and select **Save and Deploy**.
   The root directory defaults to `/`, which fails because the app is in `web`.
4. Open the Worker's **Settings > Build > Branch control**. Set the production branch to the one
   in the table and turn **Enable Preview Builds** off.
   The first build uses the repository's default branch, `main`. For staging it fails if `main`
   does not contain the app yet. Retrying repeats the same commit, so merge a new commit into
   `staging` to start a build with the right branch.
5. Test staging, promote `staging` to `main`, then repeat steps 2 to 4 with the production settings.

| Setting | Staging | Production |
| --- | --- | --- |
| Worker name | `sqlgamelab-staging` | `sqlgamelab-production` |
| Production branch | `staging` | `main` |
| Root directory | `web` | `web` |
| Build command | `npm run build` | `npm run build` |
| Deploy command | `npm run deploy:staging` | `npm run deploy:production` |
| Enable Preview Builds | Off | Off |

The deploy creates the DNS record and certificate for each address, so don't add DNS records by
hand. Finally, turn on **SSL/TLS > Edge Certificates > Always Use HTTPS** for sqlgamelab.com.

## Try it locally

`npm run preview:hosting` in `web/` builds the site and serves it with the same routing and headers
as Cloudflare. It needs no Cloudflare account.
Wrangler runs through `npx` at a pinned version rather than as a dependency, because its local
server pulls in an LGPL image library and this repo only depends on permissive licenses.
