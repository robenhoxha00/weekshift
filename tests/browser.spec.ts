import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("check, preview, apply, undo, copy and reset", async ({
  page,
  browserName,
}) => {
  const requests: string[] = [];
  page.on("request", (r) => {
    if (
      !/^http:\/\/127\.0\.0\.1:4174\/weekshift\/(assets\/[\w.-]+)?$/.test(
        r.url(),
      ) ||
      r.method() !== "GET"
    )
      requests.push(r.url());
  });
  await page.goto("./");
  const original = page.getByText("3 of 5 meetings outside working hours");
  await expect(original).toBeVisible();
  async function shot(name: string) {
    await page.evaluate(() => document.fonts.ready.then(() => true));
    if (browserName === "chromium" && process.env.CAPTURE)
      await page.screenshot({ path: "docs/" + name + ".png" });
  }
  await shot("timeline");
  await expect(
    page.locator(".hero").getByText("Sam has 3 conflicts."),
  ).toBeVisible();
  await page.getByText("Conflict details and alternatives").click();
  await expect(page.getByText(/Sam .*2026-03-09/).first()).toBeVisible();
  await page.locator(".options").evaluate((el) => el.scrollIntoView());
  await shot("conflicts");
  await page.getByText("Conflict details and alternatives").click();
  await page
    .getByRole("button", { name: "Preview 13:30", exact: true })
    .click();
  await page.getByText("Apply 13:30").click();
  await expect(
    page.getByText("0 of 5 meetings outside working hours"),
  ).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot("corrected");
  await page.getByText("Undo").click();
  await expect(original).toBeVisible();
  await page.getByText("Copy summary").click();
  await expect(
    page.getByRole("textbox", { name: "Meeting summary" }),
  ).toHaveValue(/America\/New_York/);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Edit schedule" }).click();
  await page.getByLabel("Weeks", { exact: true }).fill("1");
  await expect(page.getByRole("alert")).toContainText("26");
  await expect(original).toHaveCount(0);
  await page.getByRole("dialog").getByText("Reset sample").click();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(original).toBeVisible();

  await page.evaluate(() => window.scrollTo(0, 0));
  expect(requests).toEqual([]);
  for (const width of [360, 768, 1440, 720, 320]) {
    await page.setViewportSize({ width, height: 850 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    await shot("layout" + width);
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.evaluate(() => {
    document.body.style.zoom = "200%";
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.evaluate(() => {
    document.body.style.zoom = "100%";
  });
  await page.keyboard.press("Tab");
  expect(
    await page.evaluate(() =>
      document.activeElement?.matches(":focus-visible"),
    ),
  ).toBeTruthy();
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
});

test("calendar, longer series and participant editing", async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("./");
  await page.getByRole("button", { name: "Edit schedule" }).click();
  await page.getByText("Pick from calendar").click();
  await expect(page.getByRole("grid")).toBeVisible();
  expect(
    await page
      .getByRole("dialog")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBeTruthy();
  if (browserName === "chromium" && process.env.CAPTURE)
    await page.screenshot({
      path: "docs/layoutCalendar.png",
      animations: "disabled",
    });
  const next = page.getByRole("button", { name: /next month/i });
  await expect(next.locator("svg")).toBeVisible();
  await next.click();
  await expect(page.getByText("April 2026", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /previous month/i }).click();
  await page
    .getByRole("gridcell")
    .getByRole("button", { name: /March 3rd, 2026/ })
    .click();
  await expect(page.getByLabel("First date")).toHaveValue("2026-03-03");
  await page.getByLabel("Weeks", { exact: true }).fill("8");
  await page.getByText("Add participant").click();
  await page.getByLabel("Name", { exact: true }).last().fill("Rae");
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByText("Rae", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Next weeks" }).click();
  await expect(page.getByRole("button", { name: "Next weeks" })).toBeDisabled();
  await page.getByRole("button", { name: "Previous weeks" }).click();
  await expect(page.getByText("Tue 3 Mar").first()).toBeAttached();
});
