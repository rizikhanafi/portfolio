# EmDash Starter Template

A general-purpose starting point for building sites with [EmDash](https://github.com/emdash-cms/emdash). Runs on any Node.js server with SQLite and local file storage. Includes posts, pages, categories, and tags with minimal styling -- designed as a base you can build on rather than a finished theme.

## What's Included

- Posts with category and tag archives
- Static pages via slug routing
- No bundled seed — create one if you want dummy content
- Minimal layout and styling

## Pages

| Page | Route |
|---|---|
| Homepage | `/` |
| All posts | `/posts` |
| Single post | `/posts/:slug` |
| Category archive | `/category/:slug` |
| Tag archive | `/tag/:slug` |
| Static pages | `/:slug` |
| 404 | fallback |

## Infrastructure

- **Runtime:** Node.js
- **Database:** SQLite (local file)
- **Storage:** Local filesystem
- **Framework:** Astro with `@astrojs/node`

## Getting Started

```bash
npm install
npm run dev
```

Open http://localhost:4321/_emdash/admin and complete the setup wizard. EmDash runs database migrations during setup. The site is available at http://localhost:4321.

## Using Dummy Content

This repo does not ship a seed file, so a fresh setup starts with an empty database. If you want demo content, create a seed before completing setup:

```bash
# From a running site, export its schema ...
npx emdash export-seed > seed/seed.json

# ... or export the schema together with all existing content
npx emdash export-seed --with-content=all > seed/seed.json
```

EmDash looks for a seed in this order: `.emdash/seed.json`, `package.json#emdash.seed`, then `seed/seed.json`. If you write `seed/seed.json`, add the path to `package.json`:

```json
"emdash": {
  "label": "Starter",
  "seed": "seed/seed.json"
}
```

A seed is applied only when the database is empty and setup has not been completed. It never overwrites existing content.

## Want Cloudflare Instead?

See the [Cloudflare variant](../starter-cloudflare) for a version that deploys to Cloudflare Workers with D1 and R2.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/emdash-cms/templates/tree/main/starter-cloudflare)

## See Also

- [All templates](../)
- [EmDash documentation](https://docs.emdashcms.com/)
