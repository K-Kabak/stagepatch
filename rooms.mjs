import { chromium } from "playwright";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
const browser = await chromium.launch({ channel: "chromium" });
const url = process.argv[2] + "#" + randomBytes(32).toString("hex");
try {
  async function open() {
    const p = await browser.newPage();
    p.setDefaultTimeout(13000);
    p.on("response", (r) => {
      if (r.status() >= 400) console.log(r.status(), new URL(r.url()).pathname);
    });
    await p.goto(url);
    await p.getByText("Connected", { exact: true }).waitFor();
    return p;
  }
  const a = await open();
  const b = await open();
  await b.context().setOffline(true);
  await b.locator("select:not(.type)").selectOption("9");
  await a.locator(".row").nth(1).click();
  await a.locator("select:not(.type)").selectOption("9");
  await a
    .getByText("Offline", { exact: true })
    .waitFor({ timeout: 3000 })
    .catch(() => {});
  await b.context().setOffline(false);
  for (const page of [a, b]) await page.getByRole("alert").waitFor();
  await b.locator("select:not(.type)").selectOption("8");
  await a.getByRole("alert").waitFor({ state: "hidden" });
  const c = await open();
  assert.deepEqual(await c.locator(".row b").allTextContents(), [
    "03",
    "04",
    "05",
    "06",
    "08",
    "09",
  ]);
  console.log("PASS cross-context recovery and fresh session");
} finally {
  await browser.close();
}

