import * as esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
const V = Date.now().toString(36), out = 'dist';
const FONTS = [['Inter',500,0],['Inter',600,0],['Inter',700,0],['Montserrat',600,0],['Montserrat',700,0],['Poppins',500,0],['Poppins',600,0],['Poppins',700,0],['Figtree',700,0],['Plus Jakarta Sans',600,0],['Plus Jakarta Sans',700,0],['Outfit',600,0],['Sora',600,0],['Urbanist',700,0],['Manrope',600,0],['Manrope',700,0],['League Spartan',700,0],['Work Sans',600,0],['Rubik',600,0],['Lexend',500,0],['Space Grotesk',500,0],['Archivo',700,0],['Montserrat',900,1],['Poppins',800,1],['Inter',900,1],['Figtree',900,1],['Archivo Black',400,0],['Bricolage Grotesque',800,0],['Kanit',900,1],['Rubik',900,1],['Outfit',900,0],['Sora',800,0],['Urbanist',900,1],['Lexend',900,0],['Plus Jakarta Sans',800,1],['Manrope',800,0],['Work Sans',900,1],['Nunito',900,1],['Raleway',900,1],['Roboto',900,1],['Lato',900,1],['Open Sans',800,1],['League Spartan',900,0],['Space Grotesk',700,0],['Syne',800,0],['Unbounded',900,0],['Archivo',900,1],['Anton',400,0],['Bebas Neue',400,0],['Barlow Condensed',900,1],['Oswald',700,0],['Teko',700,0],['Fjalla One',400,0],['Big Shoulders Display',900,0],['Antonio',700,0],['League Gothic',400,0],['Saira Condensed',900,0],['Lilita One',400,0],['Luckiest Guy',400,0],['Bangers',400,0],['Bungee',400,0],['Titan One',400,0],['Fredoka',700,0],['Chewy',400,0],['Paytone One',400,0],['Passion One',900,0],['Righteous',400,0],['Russo One',400,0],['Shrikhand',400,0],['Alfa Slab One',400,0],['Abril Fatface',400,0],['Bowlby One',400,0],['Rubik Mono One',400,0],['Permanent Marker',400,0],['Caveat',700,0],['Kalam',700,0],['Patrick Hand',400,0],['Gochi Hand',400,0],['Rock Salt',400,0],['Pacifico',400,0],['Dancing Script',700,0],['Shadows Into Light',400,0],['Gloria Hallelujah',400,0],['Instrument Serif',400,1],['Playfair Display',900,1],['DM Serif Display',400,1],['Fraunces',900,1],['Merriweather',900,1],['Lora',700,1],['Libre Baskerville',700,1],['Cormorant Garamond',700,1],['EB Garamond',800,1],['Bodoni Moda',900,1],['Space Mono',700,1],['JetBrains Mono',800,1],['IBM Plex Mono',700,1],['EB Garamond',500,0],['Lora',500,0],['Figtree',400,0],['Figtree',500,0],['Figtree',600,0],['Figtree',700,0]];
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out + '/fonts', { recursive: true }); fs.mkdirSync(out + '/icons', { recursive: true });
let css = ''; const files = [];
for (const [name, w, it] of FONTS) {
  const pkg = name.toLowerCase().replace(/ /g, '-');
  for (const style of it ? ['normal', 'italic'] : ['normal']) {
    const f = `node_modules/@fontsource/${pkg}/files/${pkg}-latin-${w}-${style}.woff2`;
    if (!fs.existsSync(f)) { console.warn('missing', f); continue; }
    const dst = `fonts/${path.basename(f)}`;
    if (!files.includes(dst)) { fs.copyFileSync(f, `${out}/${dst}`); files.push(dst); }
    css += `@font-face{font-family:"${name}";font-style:${style};font-weight:${w};font-display:swap;src:url(${dst}) format("woff2")}\n`;
  }
}

// Helvetica-style font (TeX Gyre Heros, GUST font licence), shipped with the app
fs.mkdirSync(`${out}/fonts`, { recursive: true });
for (const [w, st, f] of [[400, 'normal', 'regular'], [700, 'normal', 'bold'], [400, 'italic', 'italic'], [700, 'italic', 'bolditalic']]) {
  fs.copyFileSync(`static/fonts/heros-${f}.woff2`, `${out}/fonts/heros-${f}.woff2`); files.push(`fonts/heros-${f}.woff2`);
  css += `@font-face{font-family:"Heros";font-style:${st};font-weight:${w};font-display:swap;src:url(fonts/heros-${f}.woff2) format("woff2")}\n`;
}

// sound library (SFX Kit, CC0): loaded on demand
fs.mkdirSync(`${out}/sfx`, { recursive: true });
for (const f of fs.readdirSync('static/sfx')) fs.copyFileSync(`static/sfx/${f}`, `${out}/sfx/${f}`);
fs.writeFileSync(`${out}/fonts.css`, css);
fs.mkdirSync(`${out}/vendor`, { recursive: true }); fs.mkdirSync(`${out}/models`, { recursive: true });
fs.copyFileSync('node_modules/@vladmandic/face-api/dist/face-api.esm.js', `${out}/vendor/face-api.esm.js`);
for (const f of ['ssd_mobilenetv1_model-weights_manifest.json', 'ssd_mobilenetv1_model.bin']) fs.copyFileSync(`node_modules/@vladmandic/face-api/model/${f}`, `${out}/models/${f}`);
await esbuild.build({ entryPoints: ['app.src.js'], bundle: true, minify: true, format: 'iife', target: 'chrome110', outfile: `${out}/app.js` });
fs.copyFileSync('app.css', `${out}/app.css`);
fs.writeFileSync(`${out}/index.html`, fs.readFileSync('index.html', 'utf8').replaceAll('__V__', V));
const svg = fs.readFileSync('icon.svg');
await sharp(svg).resize(192, 192).png().toFile(`${out}/icons/icon-192.png`);
await sharp(svg).resize(512, 512).png().toFile(`${out}/icons/icon-512.png`);
await sharp({ create: { width: 512, height: 512, channels: 4, background: '#0b0b0d' } }).composite([{ input: await sharp(svg).resize(400, 400).png().toBuffer(), top: 56, left: 56 }]).png().toFile(`${out}/icons/icon-maskable.png`);
fs.writeFileSync(`${out}/manifest.webmanifest`, JSON.stringify({
  name: 'GenieKutz', short_name: 'GenieKutz', start_url: './', scope: './', display: 'standalone',
  background_color: '#0b0b0d', theme_color: '#0b0b0d', description: 'Edit talking videos by their words, style captions, export up to 4K.',
  icons: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icons/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
}));
const pre = ['./', 'index.html', `app.js?v=${V}`, `app.css?v=${V}`, `fonts.css?v=${V}`, 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable.png', ...files, 'vendor/face-api.esm.js', 'models/ssd_mobilenetv1_model-weights_manifest.json', 'models/ssd_mobilenetv1_model.bin'];
fs.writeFileSync(`${out}/sw.js`, `const C='cs-${V}',P=${JSON.stringify(pre)};
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(P)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put('index.html',cp));return r}).catch(()=>caches.match('index.html')));return}
e.respondWith(caches.match(e.request).then(m=>m||fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r})))});`);
console.log('built', V);
