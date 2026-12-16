# dragonclawgaming.com

The home page of Dragon Claw Gaming, a Pokémon trading card business (TCGplayer reseller since 2021): buying from us, meeting in person, selling us cards, our free tools ([TCG Appraiser](https://tcgappraiser.com), and the Card Lot Appraiser when it launches) and a contact form.

It is plain HTML with no build step, served by Cloudflare Workers, plus a small Worker for the contact form. It fits in Cloudflare's free plan.

| File | Contents |
|---|---|
| `public/index.html` | the home page (styles inline, same look as tcgappraiser.com) |
| `public/404.html` | shown for any page that doesn't exist |
| `public/favicon.svg` | the claw mark, used as the tab icon and the logo |
| `src/worker.js` | serves `public/` and handles `POST /api/contact` |
| `wrangler.jsonc` | Cloudflare settings: name, domains, the email binding and the sender address |

## The contact form

Messages are emailed to you through Cloudflare Email Routing. Your address is never in the page or in this repository: it is a Worker secret, `CONTACT_TO`. The email comes from `website@dragonclawgaming.com` (`CONTACT_FROM` in `wrangler.jsonc`), with the visitor's address as Reply-To, so replying in your mail program answers them.

Spam protection is a hidden field that bots fill in and a check that the form wasn't sent within 3 seconds of the page opening. Both are silently dropped. If spam gets through anyway, add Cloudflare Turnstile.

## Setting up, once

1. **Turn on Email Routing.** In the Cloudflare dashboard, open dragonclawgaming.com → **Email** → **Email Routing** and turn it on; it adds the DNS records it needs.
2. **Verify your inbox.** On the **Destination addresses** tab, add the address that should receive messages, and click the link in the email Cloudflare sends there.
3. **Sign in to Cloudflare from this folder** (it opens a browser):

   ```powershell
   npx wrangler login
   ```

4. **Publish the site:**

   ```powershell
   npx wrangler deploy
   ```

   This also attaches `dragonclawgaming.com` and `www.dragonclawgaming.com` and creates their DNS records and HTTPS certificates. If Cloudflare says a DNS record already exists for either name, delete it under DNS → Records and deploy again.

5. **Tell the Worker where to send messages.** It asks for the value; type the inbox you verified in step 2:

   ```powershell
   npx wrangler secret put CONTACT_TO
   ```

6. Send yourself a test message from the live site.

## Changing the site

Install the tools once with `npm install`. To see it locally, with the form working:

```powershell
npm run dev
```

Open <http://localhost:8787>. Locally, nothing is emailed: each message is saved as an `.eml` file under `.wrangler/tmp/email/`, and the server log prints its path. The local server reads `CONTACT_TO` from `.dev.vars` (not committed; any address works).

To publish a change, commit it and push to `main`. GitHub Actions (`.github/workflows/deploy.yml`) runs `wrangler deploy`, and the site updates about a minute later. Each run is listed on the repository's **Actions** tab, where **Run workflow** also redeploys by hand. `npm run deploy` still works from this folder if you need it.

The workflow signs in to Cloudflare with two repository secrets (Settings → Secrets and variables → Actions):

- `CLOUDFLARE_ACCOUNT_ID`: the account ID, from `npx wrangler whoami`.
- `CLOUDFLARE_API_TOKEN`: a Cloudflare API token made from the **Edit Cloudflare Workers** template, limited to your account and the dragonclawgaming.com zone.

To see the Worker's logs, including failed sends, open Workers & Pages → dragonclawgaming → Logs in the dashboard.
