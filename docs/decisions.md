# Decisions

What was decided, when and why, newest first. The pull request has the details.

- **2026-12-16 – Every push to `main` publishes the site**, through GitHub Actions. (commit "Deploy to Cloudflare from GitHub Actions on every push to main")
- **2026-12-16 – Plain HTML with no build step, on Cloudflare Workers.** It fits in the free plan. (first commit)
- **2026-12-16 – Contact messages go through Cloudflare Email Routing.** The receiving address is a Worker secret, so it is never in the page or this repository. (first commit)
- **2026-12-16 – Spam protection is a hidden field and a 3-second check.** Cloudflare Turnstile can be added if spam gets through. (first commit)
