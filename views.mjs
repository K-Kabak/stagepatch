import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chromium" });
try {
  for (const width of [1440, 1280, 390]) {
    const p = await b.newPage({
      viewport: {
        width,
        height: width === 1440 ? 940 : width === 390 ? 844 : 800,
      },
    });
    await p.goto(process.argv[2] || "http://127.0.0.1:3000/");
    await p.locator(".pin").first().waitFor();
    await p.screenshot({ path: width + ".png", fullPage: true });
    await p.getByText("Equipment", { exact: true }).first().click();
    await p.locator("aside button").nth(5).click();
    await p.locator(".row").nth(6).waitFor();
    await p.getByLabel("Remove input").click();
    await p.getByText("History", { exact: true }).click();
    await p.locator("aside button").first().click();
    await p.locator(".row").nth(6).waitFor();
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.getByText("Projects & rider").click();
    await p.getByText("Blank stage").click();
    await p.locator(".row").first().waitFor({ state: "detached" });
    await p.getByText("Equipment", { exact: true }).first().click();
    await p
      .locator("aside button")
      .filter({ hasText: "Monitor" })
      .first()
      .click();
    assert.equal(await p.locator(".row b").innerText(), "O01");
    await p.locator(".type").selectOption("7");
    assert.equal(await p.locator(".row b").innerText(), "—");
    console.log(
      width,
      await p.evaluate(() => document.documentElement.scrollWidth),
    );
  }
} finally {
  await b.close();
}
