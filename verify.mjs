import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chromium" });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 940 },
  });
  page.setDefaultTimeout(5000);
  await page.goto(process.argv[2] || "http://127.0.0.1:3000/");
  await page.locator(".pin").first().waitFor();
  await page.screenshot({ path: "desktop.png", fullPage: true });
  await page.locator("select:not(.type)").selectOption("2");
  await page.getByRole("alert").waitFor();
  assert(await page.getByText("Print", { exact: true }).isDisabled());
  await page.locator("select:not(.type)").selectOption("1");
  await page.getByText("Add input").click();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.locator(".row").nth(6).waitFor();
  await page.context().setOffline(true);
  await page.reload();
  await page.locator(".row").nth(6).waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  assert(
    await page.evaluate(() => document.documentElement.scrollWidth <= 390),
  );
  console.log("PASS editor, conflict, offline reload, mobile width");
} finally {
  await browser.close();
}

