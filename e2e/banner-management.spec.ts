import { expect, test } from "@playwright/test";

const mobileViewport = { width: 390, height: 844 };

test.describe("homepage recommendation banner management", () => {
  test.use({ viewport: mobileViewport });

  test.beforeEach(async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
    await page.reload({ waitUntil: "domcontentloaded" });
  });

  test("opens the in-app recommendation page", async ({ page }) => {
    await expect(page.getByTestId("recommendation-banner")).toBeVisible();
    await page.getByTestId("recommendation-banner-image").click();
    await expect(page).toHaveURL(/\/recommendation$/);
    await expect(page.getByText("匹克球完全攻略", { exact: true })).toBeVisible();
    await expect(page.getByText("PickleSmart 精選推薦", { exact: true }).last()).toBeVisible();
  });

  test("shows the banner again after a session reload", async ({ page }) => {
    await page.getByTestId("close-recommendation-banner").last().click();
    await expect(page.getByTestId("recommendation-banner").last()).not.toBeVisible();
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("recommendation-banner")).toBeVisible();
  });

  test("keeps the admin editor behind authentication", async ({ page }) => {
    await page.goto("/admin-banner", { waitUntil: "domcontentloaded" });
    await expect(page.getByText("無法開啟管理工具", { exact: true })).toBeVisible();
    await expect(page.getByText("請先登入管理者帳號，才能管理首頁 Banner。", { exact: true })).toBeVisible();
    await expect(page.getByTestId("save-banner-settings-button")).not.toBeVisible();
  });
});
