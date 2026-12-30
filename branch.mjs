import { chromium } from "playwright";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chromium" });
try {
  const url = process.argv[2] + "#" + randomBytes(32).toString("hex");
  async function open() {
    const p = await browser.newPage();
    p.setDefaultTimeout(15000);
    await p.goto(url);
    await p.getByText("Connected", { exact: true }).waitFor();
    return p;
  }
  const a = await open(),
    b = await open();
  await b.context().setOffline(true);
  await b.locator("select:not(.type)").selectOption("15");
  await a.locator("select:not(.type)").selectOption("12");
  await a.waitForTimeout(3000);
  await b.context().setOffline(false);
  for (const page of [a, b]) {
    await page
      .getByText(/Concurrent edits/)
      .first()
      .waitFor();
    assert(await page.getByText("Print", { exact: true }).isDisabled());
  }
  await b.locator("aside button").filter({ hasText: "15" }).first().click();
  await a.getByRole("alert").waitFor({ state: "hidden" });
  const c = await open();
  assert((await c.locator(".row b").allTextContents()).includes("15"));
  await c.getByText("New 24h link").click();
  const link = await c.getByLabel("Guest URL").inputValue();
  const guest = await browser.newPage();
  await guest.goto(link);
  await guest.getByText("Connected", { exact: true }).waitFor();
  assert.equal(await guest.getByText("Revoke link").count(), 0);
  await c.getByText("Revoke link").click();
  await guest
    .getByText("Access ended", { exact: true })
    .waitFor({ timeout: 14000 });
  assert((await c.pdf({ preferCSSPageSize: true })).length > 10000);
  console.log(
    "PASS concurrent patch, explicit resolution, new reader, guest revocation and PDF generation",
  );
} finally {
  await browser.close();
}
