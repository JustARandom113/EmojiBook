# Emojibook

Emojibook turns words into emoji and emoji back into words using one fixed, public key. Everything runs in your browser, so you can share coded text without a server, account, or private key. It is a word cipher, not encryption.

## Requirements

- Node.js 22.24.0+ (22.x), 24.24.0+, or 26.15.0+
- npm 12.x (tested with 12.2.3)

Node 20 is no longer supported.

npm 12 is required because this repository uses npm's `allowScripts` installation-script policy.

No environment variables are required.

## Install and run

```bash
npm install
npm run dev
```

After the first install, only `npm run dev` is needed. Vite opens `http://127.0.0.1:5173` in your browser automatically.

For a clean install from the lockfile:

```bash
npm ci
```

### Production build

```bash
npm run build
npm run preview
```

The build is written to `dist/`. `npm run preview` serves it at `http://127.0.0.1:4173` and opens it in your browser.

If the browser does not open, use the local address printed in the terminal.

## Deployment

The production build uses root-relative asset, manifest, and service-worker paths and assumes the site is served from the domain root.

A GitHub Pages project site served from a subpath such as `/repo/` will not work without changing the Vite base path, the manifest icon paths, the service-worker registration, and the cached shell paths.

## Licensing

The application code and the derived word list are MIT licensed. The word list is based on the Google Books Ngram frequency data published by [`orgtre/google-books-ngram-frequency`](https://github.com/orgtre/google-books-ngram-frequency) under CC BY 3.0; attribution and change details are in `NOTICE.md`.
