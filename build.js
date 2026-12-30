const fs = require('fs');
const path = require('path');
const { minify } = require('terser');

const root = __dirname;
const srcPath = path.join(root, 'src', 'dh.js');
const configPath = path.join(root, 'config', 'ads.json');
const distPath = path.join(root, 'dist');
const CONFIG_MARKER = '/*__GGADS_CONFIG__*/';

function fail(message) {
  console.error(`[ggads build] ${message}`);
  process.exit(1);
}

if (!fs.existsSync(srcPath)) fail('missing src/dh.js');
if (!fs.existsSync(configPath)) fail('missing config/ads.json');

let config;
try {
  config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
} catch (error) {
  fail(`invalid config/ads.json: ${error.message}`);
}

if (!config || typeof config !== 'object' || Array.isArray(config)) fail('config must be an object');
if (!Array.isArray(config.preconnect)) fail('config.preconnect must be an array');

// Every top-level JavaScript file in dist is an ad creative, except the loader itself.
if (!fs.existsSync(distPath)) fs.mkdirSync(distPath, { recursive: true });
const adFiles = fs.readdirSync(distPath, { withFileTypes: true })
  .filter((entry) => entry.isFile() && /\.js$/i.test(entry.name) && entry.name.toLowerCase() !== 'dh.js')
  .map((entry) => entry.name)
  .sort((a, b) => a.localeCompare(b));
if (adFiles.length === 0) fail('no ad scripts found in dist/ (expected one or more *.js files other than dh.js)');

config.preconnect.forEach((origin, index) => {
  let url;
  try { url = new URL(origin); } catch (_) { fail(`invalid preconnect origin at index ${index}`); }
  if (url.protocol !== 'https:' || url.origin !== origin) fail(`preconnect[${index}] must be an HTTPS origin`);
});

if (!Number.isFinite(Number(config.version)) || Number(config.version) < 1) fail('version must be positive');
if (!Number.isFinite(Number(config.roundSeconds)) || Number(config.roundSeconds) < 1) fail('roundSeconds must be at least 1');
if (!Number.isFinite(Number(config.requestTimeoutMs)) || Number(config.requestTimeoutMs) < 1000) fail('requestTimeoutMs must be at least 1000');
const source = fs.readFileSync(srcPath, 'utf8');
if (!source.includes(CONFIG_MARKER)) fail('config marker not found in src/dh.js');
if (!source.includes('fetchPriority') || !source.includes('STATIC_AD_FILES')) fail('early loading and automatic ad discovery support is required');

const embedded = source.replace(
  CONFIG_MARKER,
  `var STATIC_CONFIG = ${JSON.stringify(config)}; var STATIC_AD_FILES = ${JSON.stringify(adFiles)};`
);

(async () => {
  const result = await minify(embedded, {
    compress: { passes: 2, drop_console: true, drop_debugger: true },
    mangle: true,
    format: { comments: false }
  });
  if (result.error) throw result.error;
  if (!result.code) fail('Terser returned empty output');

  fs.mkdirSync(distPath, { recursive: true });
  fs.writeFileSync(path.join(distPath, 'dh.js'), `${result.code}\n`);
  fs.writeFileSync(
    path.join(distPath, 'index.html'),
    '<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>ggads</title></head><body><h1>ggads</h1></body></html>\n'
  );
  console.log(`[ggads build] generated loader for ${adFiles.length} ad script(s): ${adFiles.join(', ')}`);
})();
