# GGADS loading notes

- Keep the GGADS loader in the publisher document head with `async`; do not wait for DOMContentLoaded or window load.
- The build scans top-level `dist/*.js` files, excludes `dh.js`, and embeds the sorted ad filename list in the loader.
- Ad discovery adds no browser request: only the selected ad script is requested.
- Each ad file has equal selection weight; one ad is selected per page load.
- Preserve the 60-second browser-side rotation state.
- A definite network error may fall back through the remaining ads. An ambiguous timeout stops without injecting another script to avoid two scripts executing late.
- Set high fetch priority on the selected script.
- Histats remains independently scheduled through requestIdleCallback (with a setTimeout fallback).
- Script `load` does not prove that an ad creative rendered or was viewable.
- Diagnostics remain local to the visitor's browser.
