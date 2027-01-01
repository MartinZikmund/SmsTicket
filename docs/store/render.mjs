// Draws the store images around the captured app screens.
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { FEATURE, STOPS } from "./content.mjs";

const ICONS = path.resolve(import.meta.dirname, "../../src/SmsTicket/Assets/Icons");
const BLUE = "#0B5FB8";
const NIGHT = "#0A1A33";
const AMBER = "#FFB81C";

// DIN, the lettering of signs and timetables: Bahnschrift on Windows, DIN Alternate on macOS
const FONT = `font-family: Bahnschrift, "DIN Alternate", sans-serif; font-weight: 600;`;

/** Framed store screenshots. The app screen fills what the header and margins leave. */
export const FRAMED = [
  { name: "play-phone", width: 1080, height: 1920, header: 320, margin: 66, appWidth: 430 },
  { name: "iphone-6.9", width: 1290, height: 2796, header: 440, margin: 84, appWidth: 430 },
  { name: "iphone-6.3", width: 1206, height: 2622, header: 412, margin: 78, appWidth: 430 },
  { name: "ipad-13", width: 2064, height: 2752, header: 450, margin: 120, appWidth: 740 },
];

/** Google asks for tablet screenshots without added text, so these are the bare app. */
export const BARE = [{ name: "play-tablet", width: 1440, height: 2560, appWidth: 660 }];

export const screenSize = (format) => {
  const width = format.width - 2 * (format.margin ?? 0);
  const height = format.height - (format.header ?? 0) - (format.margin ?? 0);
  const scale = width / format.appWidth;
  return { width: format.appWidth, height: Math.round(height / scale), scale };
};

const tram = async () =>
  (await fs.readFile(path.join(ICONS, "icon_foreground.svg"), "utf8"))
    .replace(/<!--[\s\S]*?-->/, "")
    .replace('viewBox="18 18 72 72"', 'viewBox="30 23 48 60"')
    .replace(/width="\d+" height="\d+"/, "");

const html = (width, height, background, body) => `<!DOCTYPE html><meta charset="utf-8"><style>
* { margin: 0; box-sizing: border-box; }
body { width: ${width}px; height: ${height}px; overflow: hidden; position: relative; background: ${background}; color: #fff; ${FONT} }
body > * { position: absolute; }
</style>${body}`;

function stopPage(format, stop, index, lang, screen, tramSvg) {
  const { width, height, header, margin } = format;
  const size = Math.round(Math.min(width * 0.07, header * 0.26));
  const line = Math.round(header * 0.76);
  const stroke = Math.round(header * 0.05);
  const radius = Math.round(stroke * 1.5);
  const last = index === STOPS.length - 1;
  const stopX = last ? width - margin - radius : margin + radius;
  const background = stop.theme === "Dark" ? NIGHT : BLUE;
  const tramHeight = Math.round(header * 0.58);

  return html(width, height, background, `
<svg width="${width}" height="${header}">
  <path d="M${index === 0 ? stopX : -stroke} ${line}H${last ? stopX : width + stroke}" stroke="${AMBER}" stroke-width="${stroke}"/>
  <circle cx="${stopX}" cy="${line}" r="${radius}" fill="#fff" stroke="${background}" stroke-width="${stroke * 0.5}"/>
</svg>
<h1 style="left:${margin}px; bottom:${height - line + radius * 1.25}px; font: inherit; font-size:${size}px; line-height:1; white-space:nowrap">${stop[lang]}</h1>
${index === 0 ? `<div style="right:${margin}px; top:${line - stroke / 2 - tramHeight}px; height:${tramHeight}px; aspect-ratio:48/60">${tramSvg}</div>` : ""}
<img src="${screen}" style="left:${margin}px; top:${header}px; width:${width - 2 * margin}px; height:${height - header - margin}px; border-radius:${Math.round(width * 0.03)}px">`);
}

function featurePage(lang, tramSvg) {
  // 13 cities, 13 stops
  const track = "M-20 352H586L654 420H1044";
  const stops = [...Array.from({ length: 9 }, (_, i) => [48 + i * 64, 352]), [620, 386], [684, 420], [936, 420], [988, 420]];
  const [name, line] = FEATURE[lang];
  return html(1024, 500, BLUE, `
<svg width="1024" height="500">
  <path d="${track}" fill="none" stroke="${AMBER}" stroke-width="16" stroke-linejoin="round"/>
  ${stops.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="#fff" stroke="${BLUE}" stroke-width="6"/>`).join("")}
</svg>
<h1 style="left:80px; top:118px; font:inherit; font-size:88px; line-height:1">${name}</h1>
<p style="left:82px; top:226px; font-size:33px; font-weight:400; line-height:1.2; white-space:nowrap">${line}</p>
<div style="left:704px; top:152px; height:260px; aspect-ratio:48/60">${tramSvg}</div>`);
}

// Through a canvas: Google wants the icon with an alpha channel, which screenshots of opaque pages don't have
async function renderIcon(context, file) {
  const layer = async (name) => "data:image/svg+xml;base64," + Buffer.from((await fs.readFile(path.join(ICONS, name), "utf8"))
    .replace('viewBox="0 0 108 108"', 'viewBox="18 18 72 72"')).toString("base64");
  const page = await context.newPage();
  const png = await page.evaluate(async (layers) => {
    const canvas = Object.assign(document.createElement("canvas"), { width: 512, height: 512 });
    for (const src of layers) {
      const image = Object.assign(new Image(), { src });
      await image.decode();
      canvas.getContext("2d").drawImage(image, 0, 0, 512, 512);
    }
    return canvas.toDataURL("image/png").split(",")[1];
  }, [await layer("icon.svg"), await layer("icon_foreground.svg")]);
  await page.close();
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, Buffer.from(png, "base64"));
}

export async function render(browser, out, langs) {
  const context = await browser.newContext({ deviceScaleFactor: 1 });
  const shoot = async (width, height, content, file) => {
    await fs.mkdir(path.dirname(file), { recursive: true });
    const source = `${file}.html`;
    await fs.writeFile(source, content);
    const page = await context.newPage();
    await page.setViewportSize({ width, height });
    await page.goto(pathToFileURL(source).href);
    // JPEG has no alpha channel, which both stores forbid for screenshots
    await page.screenshot({ path: file, type: "jpeg", quality: 95 });
    await page.close();
    await fs.rm(source);
  };

  const tramSvg = await tram();
  const jobs = [renderIcon(context, path.join(out, "play-icon.png"))];
  for (const lang of langs) {
    jobs.push(shoot(1024, 500, featurePage(lang, tramSvg), path.join(out, lang, "play-feature-graphic.jpg")));
    for (const format of FRAMED) {
      STOPS.forEach((stop, i) => {
        const screen = pathToFileURL(path.join(out, "screens", lang, `${format.name}-${stop.key}.png`)).href;
        jobs.push(shoot(format.width, format.height, stopPage(format, stop, i, lang, screen, tramSvg),
          path.join(out, lang, `${format.name}-${i + 1}-${stop.key}.jpg`)));
      });
    }
    for (const format of BARE) {
      STOPS.forEach((stop, i) => jobs.push(shoot(format.width, format.height,
        html(format.width, format.height, "#000", `<img src="${pathToFileURL(path.join(out, "screens", lang, `${format.name}-${stop.key}.png`)).href}" style="width:100%;height:100%">`),
        path.join(out, lang, `${format.name}-${i + 1}-${stop.key}.jpg`))));
    }
  }
  await Promise.all(jobs);
  await context.close();
}
