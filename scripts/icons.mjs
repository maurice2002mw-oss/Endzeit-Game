// Erzeugt die App-Symbole. Braucht Playwright, wird nur bei einer Änderung des Symbols ausgeführt.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const wurzel = execSync('npm root -g').toString().trim();
const { chromium } = createRequire(`${wurzel}/`)('playwright');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100%" height="100%">
<rect width="100" height="100" fill="#1b1d1a"/><circle cx="50" cy="46" r="21" fill="#c98f4a"/>
<path d="M18 68h12V54l9-8 9 8v14h7V44h5v-8h5v8h5v24h12v10H18z" fill="#4c5246"/>
<path d="M36 58h6v10h-6z" fill="#c98f4a"/></svg>`;
const browser = await chromium.launch();
for (const [name, px] of [['icon-192', 192], ['icon-512', 512], ['apple-touch-icon', 180]]) {
  const seite = await browser.newPage({ viewport: { width: px, height: px } });
  await seite.setContent(`<style>*{margin:0}svg{display:block}</style>${svg}`);
  await seite.screenshot({ path: `public/${name}.png` });
}
await browser.close();
