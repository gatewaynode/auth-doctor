/**
 * Post-build script: extracts SvelteKit's inline bootstrap <script> from
 * panel/index.html into an external file, so it works under Chrome MV3's CSP.
 */
import { readFileSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const htmlPath = resolve(__dirname, '../extension/index.html');

let html = readFileSync(htmlPath, 'utf-8');

// Extract the inline script content
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
if (!scriptMatch) {
  console.log('No inline script found — skipping.');
  process.exit(0);
}

let scriptContent = scriptMatch[1];

// Fix for external script context:
// - __sveltekit_* MUST remain a bare assignment (implicit global) — SvelteKit modules
//   access it as a free variable. Adding const/let would block-scope it.
// - document.currentScript doesn't work in external scripts loaded after parse
scriptContent = scriptContent.replace(
  'document.currentScript.parentElement',
  'document.querySelector("[data-sveltekit-preload-data]") ?? document.body.firstElementChild'
);

// Prepend URL fix: Chrome extension popups load as /index.html but
// SvelteKit's router only matches /. Rewrite before the router boots.
const urlFix = `// Fix pathname for Chrome extension popup context
if (location.pathname.endsWith("/index.html")) {
  history.replaceState(null, "", location.pathname.replace(/\\/index\\.html$/, "/"));
}
`;

// Write external boot script
const bootPath = resolve(__dirname, '../extension/boot.js');
writeFileSync(bootPath, urlFix + scriptContent.trim() + '\n');

// Replace inline script with external reference
html = html.replace(
  /<script>[\s\S]*?<\/script>/,
  '<script src="boot.js"></script>'
);

writeFileSync(htmlPath, html);
console.log('Extracted inline script to boot.js');
