# The Full 80 (public version)

The game plus the live server for head to head. Runs on Cloudflare Workers.

## Put it online

**From GitHub (updates go live by themselves)**

1. Put everything in this folder in a GitHub repository.
2. In the Cloudflare dashboard open Workers & Pages, choose Create application, then Import a repository.
3. Pick the repository, keep the settings as they are, and choose Save and Deploy.

The project name in Cloudflare must be `the-full-80-public`, the same as in `wrangler.jsonc`.

**From a computer with Node installed**

```
npm install
npx wrangler deploy
```

It opens a browser to sign in to Cloudflare, then prints the address of the game.

## What is where

- `public/` is the game
- `src/worker.js` passes messages between two phones in the same game. It stores nothing.
- `wrangler.jsonc` is the Cloudflare set-up

Search engines are told not to list the site. To change that, remove `noindex` from `public/_headers` and `public/index.html`.
