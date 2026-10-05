import { expect, test, type Page } from "@playwright/test";

const mobileViewport = { width: 390, height: 844 };

async function resetBrowserState(page: Page) {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.reload({ waitUntil: "domcontentloaded" });
}

async function addPlayers(page: Page, count: number) {
  for (let index = 1; index <= count; index += 1) {
    await page.getByTestId("roster-add-player-button").click();
    await page.getByPlaceholder("請輸入姓名").fill(`E2E 球友 ${index}`);
    await page.getByTestId("roster-add-and-checkin-button").click();
  }
}

async function confirmRoster(page: Page) {
  await page.getByTestId("confirm-roster-button").click();
  await expect(page.getByText("名單已確認，可開始分組。", { exact: true })).toBeVisible();
}

async function saveRoundScores(page: Page) {
  const teamAInputs = page.locator('input[data-testid^="score-input-"][data-testid$="-a"]');
  const teamBInputs = page.locator('input[data-testid^="score-input-"][data-testid$="-b"]');
  const saveButtons = page.locator('[data-testid^="save-score-"]');
  const courtCount = await saveButtons.count();

  expect(await teamAInputs.count()).toBe(courtCount);
  expect(await teamBInputs.count()).toBe(courtCount);
  for (let courtIndex = 0; courtIndex < courtCount; courtIndex += 1) {
    await teamAInputs.nth(courtIndex).fill("11");
    await teamBInputs.nth(courtIndex).fill("9");
  }
  while (await saveButtons.count() > 0) {
    await saveButtons.first().click();
  }
}

test.describe("Phase 2B-7 browser lifecycle", () => {
  test.use({ viewport: mobileViewport });

  test.beforeEach(async ({ page }) => {
    await resetBrowserState(page);
  });

  test("blocks direct grouping and rotation navigation before confirmations", async ({ page }) => {
    await page.goto("/grouping", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("grouping-roster-guard-back-button")).toBeVisible();
    await expect(page.getByText("尚未完成今日確認", { exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/grouping$/);

    await page.goto("/rotation", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("rotation-roster-guard-back-button")).toBeVisible();
    await expect(page.getByText("尚未完成今日確認", { exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/rotation$/);
  });

  test("shows a contained recommendation banner and closes it without blocking home actions", async ({ page }) => {
    await expect(page.getByTestId("recommendation-banner")).toBeVisible();
    await expect(page.getByTestId("recommendation-banner-image")).toBeVisible();
    await expect(page.getByTestId("close-recommendation-banner")).toBeVisible();
    await expect(page.getByTestId("close-recommendation-banner")).toHaveCSS("background-color", "rgb(217, 45, 32)");
    await expect(page.getByTestId("recommendation-banner-image").locator("img")).toHaveJSProperty("naturalWidth", 1672);
    await expect(page.getByTestId("recommendation-banner-image").locator("img")).toHaveJSProperty("naturalHeight", 941);
    const bannerBox = await page.getByTestId("recommendation-banner-image").boundingBox();
    expect(bannerBox).not.toBeNull();
    expect(bannerBox?.width).toBeGreaterThan(0);
    expect(bannerBox?.height).toBeGreaterThan(0);
    expect((bannerBox?.width ?? 0) / (bannerBox?.height ?? 1)).toBeCloseTo(1672 / 941, 2);

    await page.getByTestId("close-recommendation-banner").click();
    await expect(page.getByTestId("recommendation-banner")).not.toBeVisible();
    await expect(page.getByTestId("roster-button")).toBeVisible();
    await expect(page.getByTestId("attendance-button")).toBeVisible();
  });

  test("completes roster, grouping, four rounds, activity completion and reset", async ({ page }) => {
    await expect(page.getByTestId("roster-button")).toBeVisible();
    await page.getByRole("button", { name: "今日名單／報到" }).click();
    await expect(page).toHaveURL(/\/roster$/);
    await addPlayers(page, 8);
    await confirmRoster(page);
    await page.getByTestId("go-grouping-button").click();
    await expect(page).toHaveURL(/\/grouping$/);
    await expect(page.getByTestId("rpe-guest-1-13")).toBeEnabled();
    await page.getByTestId("rpe-guest-1-13").click();
    await expect(page.getByText("RPE: 13", { exact: true })).toBeVisible();

    await expect(page.getByTestId("smart-grouping-button")).toBeEnabled();
    await page.getByTestId("smart-grouping-button").click();
    await expect(page.getByTestId("confirm-grouping-button")).toBeVisible();

    await page.getByTestId("confirm-grouping-button").click();
    await expect(page.getByTestId("go-rotation-button")).toBeVisible();
    await page.getByTestId("go-rotation-button").click();
    await expect(page).toHaveURL(/\/rotation$/);

    for (let round = 1; round <= 4; round += 1) {
      await expect(page.getByText(`第 ${round} 輪`, { exact: true })).toBeVisible();
      await expect(page.getByTestId("round-progress-card")).toContainText(`已完成 0 /`);
      await saveRoundScores(page);
      await expect(page.getByTestId("round-progress-card")).toContainText(/已完成 [2-3] \/|已完成 1 \/|已完成 0 \/|已完成 3 \/|已完成 2 \/|已完成 1 \/|已完成 0 \//);
      await page.getByTestId("complete-round-button").click();
      await page.getByTestId("confirm-round-completion-button").click();
      if (round < 4) {
        await page.getByTestId("next-round-button").click();
      }
    }

    await expect(page.getByTestId("end-match-button")).toBeEnabled();
    await page.getByTestId("end-match-button").click();
    await page.getByTestId("web-confirm-end-match-button").click();
    await page.getByTestId("keep-players-button").click();

    await expect(page).toHaveURL(/\/activity-complete$/);
    await expect(page.getByText("本次比賽已結束", { exact: true })).toBeVisible();
    await expect(page.getByText("4 輪", { exact: true })).toBeVisible();
    await expect(page.getByTestId("completed-match-results")).toBeVisible();
    await expect(page.getByTestId("completed-match-results")).toContainText("11：9");
    await expect(page.getByTestId("completed-match-results")).toContainText("A隊勝");

    await page.getByTestId("activity-complete-home-button").click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText("今日參加人數", { exact: true }).last()).toBeVisible();
    await expect(page.getByLabel("目前 0 位球友已參加").last()).toBeVisible();
  });

  test("restores roster confirmation after browser refresh", async ({ page }) => {
    await expect(page.getByTestId("roster-button")).toBeVisible();
    await page.getByRole("button", { name: "今日名單／報到" }).click();
    await expect(page).toHaveURL(/\/roster$/);
    await addPlayers(page, 2);
    await confirmRoster(page);

    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByText("名單已確認，可開始分組。", { exact: true })).toBeVisible();
    await expect(page.getByTestId("go-grouping-button")).toBeVisible();
  });

  test("keeps feedback, Demo and Player Directory routes independent", async ({ page }) => {
    await page.goto("/feedback/e2e-token", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("此回饋連結不存在或已失效。", { exact: true })).toBeVisible();
    await expect(page.getByText("尚未完成今日名單確認", { exact: true })).not.toBeVisible();

    await page.goto("/demo", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("demo-12-players-button")).toBeVisible();

    await page.goto("/player-directory", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("球友資料", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("尚未完成今日確認", { exact: true })).not.toBeVisible();
  });
});
