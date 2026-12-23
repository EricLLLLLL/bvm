# website

To install dependencies:

```bash
bun install
```

To preview the documentation locally, run the following from `website/`.

```bash
bun run dev
```

The site uses VitePress local search with a separate index for each language. Open search with `Ctrl+K`, `Cmd+K` or `/`. Try `bvm use`, `.bvmrc` and `bvm-core` in both languages, then `版本切换` and `国内镜像` on the Chinese site.

Edit the repository READMEs to change the getting-started guides. The build syncs them before creating the Markdown mirrors, `llms.txt`, search indexes and sitemap. Register new guide pages in `generate-ai-docs.ts` and link them from the navigation.

The English architecture guide comes from `my-skills/bvm-architect/references/architecture.md`. Maintain its Chinese translation in `docs/zh/guide/architecture.md`.

## Analytics (optional)

This VitePress site supports optional Umami analytics injection at build time.

Set both env vars (and build in production) to enable:

- `BVM_UMAMI_SRC` (example: `https://umami.example.com/script.js`)
- `BVM_UMAMI_WEBSITE_ID` (example: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`)

## Search verification

This VitePress site supports build-time search engine verification tags:

- `BVM_GOOGLE_SITE_VERIFICATION`
- `BVM_BING_SITE_VERIFICATION`
- `BVM_BAIDU_SITE_VERIFICATION`

Google and Baidu fall back to the public verification tags in `website/docs/.vitepress/site.ts`. The Baidu tag appears on the root homepage. These values are visible in the HTML. Keep private submission credentials out of the build and repository.

## Build and deploy

Use this flow when you need to refresh the public site:

```bash
bun install
bun run build
```

Build output:

- `website/docs/.vitepress/dist`

Key files to verify before deployment:

- `website/docs/.vitepress/dist/index.html`
- `website/docs/.vitepress/dist/robots.txt`
- `website/docs/.vitepress/dist/sitemap.xml`

If the code is already pushed but `bvm-core.nexsail.top` still shows old content, the issue is in the external deploy step or CDN cache, not in VitePress source generation.

## WeChat QR assets

Replace the placeholder QR codes used by:

- `website/docs/wechat.md`
- `website/docs/zh/wechat.md`

Assets:

- `website/docs/public/media/wechat-qrcode.svg`
- `website/docs/public/media/wechat-qrcode-npm.svg`

This project was created using `bun init` in bun v1.3.6. [Bun](https://bun.com) is a fast all-in-one JavaScript runtime.
