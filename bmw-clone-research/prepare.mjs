import { readFileSync, writeFileSync } from "fs";

const R = "F:/Santi Pulse/new websites/bmw-clone-research";
const APP = "F:/Santi Pulse/new websites/bmw-clone";

const rewriteUrls = (s) =>
  s
    .replace(/https:\/\/files\.(staging\.)?peachworlds\.com\/website\/[a-f0-9-]+\//g, "/assets/")
    // don't ship the licensed soundtrack
    .replace(/\/assets\/falco-der-kommissar-reverb2\.mp3/g, "/assets/soundtrack.mp3");

// ---- overlay HTML ----
let html = readFileSync(`${R}/body-full.html`, "utf8");
html = html
  .replace(/<script[\s\S]*?<\/script>/gi, "")
  .replace(/<style[\s\S]*?<\/style>/gi, "")
  .replace(/<canvas[^>]*><\/canvas>/gi, "")
  .replace(/url\(&quot;blob:[^)]*&quot;\)/gi, 'url(&quot;/assets/audio-on.svg&quot;)');
html = rewriteUrls(html);
writeFileSync(`${APP}/app/overlay.html.ts`, "export const OVERLAY_HTML = " + JSON.stringify(html) + ";\n");

// ---- site css ----
let css = readFileSync(`${R}/assets/styles.css`, "utf8");
css = rewriteUrls(css);
const base = readFileSync(`${R}/assets/website-base.css`, "utf8");
writeFileSync(`${APP}/app/site.css`, base + "\n" + css);

// ---- loading screen html for reference ----
console.log("overlay.html.ts bytes:", html.length, "site.css bytes:", css.length);
