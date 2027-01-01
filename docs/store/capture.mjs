// Takes the app's screens from the WebAssembly head: any size, no ads, no status bar, same Skia rendering as on phones.
import fs from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { NOW, history, settings } from "./content.mjs";

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".wasm": "application/wasm", ".json": "application/json", ".css": "text/css" };

export async function serve(root) {
  const server = http.createServer(async (request, response) => {
    const name = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    const file = path.join(root, name.endsWith("/") ? `${name}index.html` : name);
    try {
      if (!path.resolve(file).startsWith(path.resolve(root))) {
        throw new Error("Outside the app");
      }
      const data = await fs.readFile(file);
      response.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" }).end(data);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}

const byId = (page, id) => page.locator(`[xamlautomationid="${id}"]`).first();

async function waitForApp(page) {
  await page.locator("#uno-enable-accessibility").waitFor({ state: "attached", timeout: 90_000 });
}

async function enableAccessibility(page) {
  await page.locator("#uno-enable-accessibility").evaluate((button) => button.click());
  await byId(page, "CitySwitcherButton").waitFor({ state: "attached", timeout: 30_000 });
}

// The accessibility elements mirror the canvas but don't take input, so tap where they are.
// Taps, because a mouse would bring up tooltips and scroll bars.
async function tap(page, locator) {
  await locator.waitFor({ state: "attached" });
  const box = await locator.boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}

const OPEN = {
  cities: (page) => tap(page, byId(page, "CitySwitcherButton")),
  info: (page) => tap(page, byId(page, "CityInfoButton")),
  history: (page, lang) => tap(page, page.getByLabel(lang === "cs" ? "Historie" : "History", { exact: true }).first()),
};

export async function capture(browser, url, { lang, stop, width, height, scale, file }) {
  const context = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: scale, timezoneId: "Europe/Prague",
    locale: lang === "cs" ? "cs-CZ" : "en-GB", serviceWorkers: "block", hasTouch: true,
  });
  try {
    const page = await context.newPage();
    await page.clock.setFixedTime(NOW);
    await context.addInitScript((values) => {
      for (const [key, value] of Object.entries(values)) {
        localStorage.setItem(`UnoApplicationDataContainer_Local_${key}`, `System.String:${value}`);
      }
    }, settings(lang, stop));

    await page.goto(url);
    await waitForApp(page);
    await page.evaluate((json) => new Promise((resolve, reject) => {
      FS.writeFile("/local/purchase-history.json", json);
      FS.syncfs(false, (error) => error ? reject(error) : resolve());
    }), JSON.stringify(history(lang)));

    await page.reload();
    await waitForApp(page);
    // Photo, active tickets and the first layout
    await page.waitForTimeout(3000);
    if (OPEN[stop.key]) {
      // Turning it on focuses a button and shows its tooltip, so only where something needs tapping
      await enableAccessibility(page);
      await OPEN[stop.key](page, lang);
      await page.waitForTimeout(2000);
    }

    await page.screenshot({ path: file });
  } finally {
    await context.close();
  }
}
