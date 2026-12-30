# GGADS

GGADS is a static Cloudflare Pages ad loader. Ad provider scripts are bundled in this repository and served from the same site.

## Integration

Add the loader inside the publisher site's `<head>`:

```html
<script async src="https://ggads-24k.pages.dev/dh.js"></script>
```

Do not use `defer` or wait for `window.onload`. The loader inserts one local provider script as soon as it executes and sets high fetch priority.

## Add or remove ad creatives

Put each ad creative directly in the top level of `dist/` as a JavaScript file:

- `dist/shang.js`
- `dist/xia.js`
- `dist/ais.js`
- `dist/aix.js`

At build time, `build.js` scans `dist/*.js`, excludes `dh.js`, sorts the remaining filenames, and embeds that list into the generated loader. All discovered ads have equal selection weight.

To add or remove an ad, add or delete its JS file and rebuild. No edit to `src/dh.js`, `config/ads.json`, or a separate manifest is required. The loader does not make a manifest request, so discovery adds no extra browser network round trip.

## Selection and fallback

- One ad is selected per page load.
- Selection is randomized among providers not yet selected in the current 60-second browser-side rotation window.
- A definite network error can fall back through the remaining available ads.
- An ambiguous timeout does not inject another script because the first script may still execute late.
- Desktop visitors skip ad creatives when `mobileOnly` is enabled.

The browser `load` event only means the JavaScript resource arrived; it does not prove a creative rendered or was viewable.

## Statistics and diagnostics

Histats remains enabled and is loaded independently during idle time. GGADS diagnostics remain local to the visitor's browser:

- `window.__ggads_last_result`
- `localStorage.__ggads_last_result_v3`
- `ggads:result` custom event

## Build

```bash
npm install
npm run build
```

Cloudflare Pages settings: build command `npm run build`, output directory `dist`. The build generates `dist/dh.js` and `dist/index.html` without overwriting ad creative files.
