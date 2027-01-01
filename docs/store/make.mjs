// Makes every store image: node make.mjs [--app <published wwwroot>] [--lang en] [--format play-phone]
import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { chromium } from "playwright-core";
import { capture, serve } from "./capture.mjs";
import { STOPS } from "./content.mjs";
import { BARE, FRAMED, render, screenSize } from "./render.mjs";

const { values } = parseArgs({ options: { app: { type: "string" }, lang: { type: "string" }, format: { type: "string" }, "render-only": { type: "boolean" } } });
const here = import.meta.dirname;
const out = path.join(here, "out");
const langs = values.lang ? [values.lang] : ["en", "cs"];
const PARALLEL = 6;

const browser = await chromium.launch({ channel: "msedge", args: ["--enable-unsafe-swiftshader"] });
try {
  if (!values["render-only"]) {
    await captureAll(values.app ?? publishApp());
  }
  await render(browser, out, langs);
  console.log(`Done: ${out}`);
} finally {
  await browser.close();
}

function publishApp() {
  const app = path.join(out, "app");
  console.log("Publishing the WebAssembly app, this takes a few minutes...");
  execFileSync("dotnet", ["publish", path.join(here, "../../src/SmsTicket/SmsTicket.csproj"), "-f", "net11.0-browserwasm",
    "-c", "Debug", "-p:CompressionEnabled=false", "-v", "q", "-o", app], { stdio: "inherit" });
  return path.join(app, "wwwroot");
}

async function captureAll(app) {
  const server = await serve(app);
  const jobs = [];
  for (const lang of langs) {
    await fs.mkdir(path.join(out, "screens", lang), { recursive: true });
    for (const format of [...FRAMED, ...BARE].filter((f) => !values.format || f.name === values.format)) {
      for (const stop of STOPS) {
        jobs.push({ lang, stop, ...screenSize(format), file: path.join(out, "screens", lang, `${format.name}-${stop.key}.png`) });
      }
    }
  }

  let next = 0;
  await Promise.all(Array.from({ length: PARALLEL }, async () => {
    while (next < jobs.length) {
      const job = jobs[next++];
      try {
        await capture(browser, server.url, job);
      } catch (error) {
        console.log(`${path.basename(job.file)} (${job.lang}) failed, trying once more: ${error.message.split("\n")[0]}`);
        await capture(browser, server.url, job);
      }
      console.log(`${path.basename(job.file)} (${job.lang})`);
    }
  }));
  server.close();
}
