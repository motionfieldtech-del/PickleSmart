import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const homeSource = readFileSync("app/(tabs)/index.tsx", "utf8");
const groupingSource = readFileSync("app/grouping.tsx", "utf8");
const rotationSource = readFileSync("app/rotation.tsx", "utf8");
const activityCompleteSource = readFileSync("app/activity-complete.tsx", "utf8");
const playerDirectorySource = readFileSync("app/player-directory.tsx", "utf8");

const mobileScreenSources = [homeSource, groupingSource, rotationSource];

describe("主要操作入口繫結", () => {
  it("首頁的參加、今日分組與輪轉排程入口皆已連接", () => {
    expect(homeSource).toContain('testID="attendance-button"');
    expect(homeSource).toContain("beginCheckIn()");
    expect(homeSource).toContain('router.push("/grouping" as never)');
    expect(homeSource).toContain('router.push("/rotation" as never)');
    expect(homeSource).toContain('testID="demo-tutorial-button"');
    expect(homeSource).toContain('router.push("/demo" as never)');
    expect(homeSource).toContain('testID="feedback-button"');
    expect(homeSource).toContain("savedPlayers");
    expect(homeSource).toContain('testID="saved-players-hint"');
    expect(homeSource).toContain("已保留球友 {savedPlayers.length} 位");
    expect(homeSource).toContain("可從「球友資料」加入今日活動");
    expect(homeSource).toContain('router.push("/player-directory" as never)');
    expect(homeSource).toContain("程式開發者：陳品言");
  });

  it("今日分組頁具備智慧分組、重新分組與確認分組操作", () => {
    expect(groupingSource).toContain('testID={`checkin-${player.id}`}');
    expect(groupingSource).toContain('testID="confirm-roster-button"');
    expect(groupingSource).toContain('testID="smart-grouping-button"');
    expect(groupingSource).toContain('testID="regroup-button"');
    expect(groupingSource).toContain('testID="confirm-grouping-button"');
    expect(groupingSource).toContain('testID="go-rotation-button"');
    expect(groupingSource).toContain("setIsConfirmed(true)");
    expect(groupingSource).toContain("目前人數不足 12 人，仍可進行分組。");
    expect(groupingSource).toContain("todayPlayers.filter");
    expect(groupingSource).toContain("prepareGroupingPlayers(checkedInPlayers");
    expect(groupingSource).toContain("createSmartGroups(prepared.inputPlayers, 0)");
    expect(groupingSource).toContain('testID={`rest-${player.id}`}');
    expect(groupingSource).toContain("const hasMinimumRosterSize = checkedInPlayers.length >= 2;");
    expect(groupingSource).toContain("const isRosterConfirmed = rosterConfirmed && hasMinimumRosterSize;");
    expect(groupingSource).toContain("if (!hasMinimumRosterSize)");
    expect(groupingSource).toContain("disabled={isRosterConfirmed || !hasMinimumRosterSize}");
    expect(groupingSource).toContain("至少需要 2 位球友已報到");
    expect(groupingSource).toContain("自覺用力程度（RPE）");
    expect(groupingSource).toContain("Array.from({ length: 15 }, (_, index) => index + 6)");
    expect(groupingSource).toContain('testID={`rpe-${player.id}-${rpe}`}');
    expect(groupingSource).toContain("活動負荷：{player.activityLoadLevel}");
    expect(groupingSource).toContain("尚未填寫");
  });

  it("輪轉排程頁具備下一輪、完整排程與重新產生操作", () => {
    expect(rotationSource).toContain('testID="next-round-button"');
    expect(rotationSource).toContain('testID="complete-round-button"');
    expect(rotationSource).toContain('testID="confirm-round-completion-button"');
    expect(rotationSource).toContain('testID="toggle-full-schedule-button"');
    expect(rotationSource).toContain('testID="regenerate-rotation-button"');
    expect(rotationSource).toContain('testID="end-match-button"');
    expect(rotationSource).toContain('testID="keep-players-button"');
    expect(rotationSource).toContain('testID="delete-new-players-button"');
    expect(rotationSource).toContain('testID="confirm-delete-new-players-button"');
    expect(rotationSource).toContain('router.replace("/activity-complete" as never)');
    expect(rotationSource).toContain("const canEndMatch = groupingConfirmed;");
    expect(rotationSource).not.toContain("const canEndMatch = groupingConfirmed && Boolean(schedule);");
    expect(rotationSource).toContain('Alert.alert("結束今天的比賽？"');
    expect(rotationSource).toContain('{ text: "取消", style: "cancel" }');
    expect(rotationSource).toContain('{ text: "結束比賽", style: "destructive", onPress: () => setEndMatchStep("choices") }');
    expect(rotationSource).toContain('Platform.OS === "web"');
    expect(rotationSource).toContain('testID="web-end-match-begin-confirmation"');
    expect(rotationSource).toContain('testID="web-confirm-end-match-button"');
    expect(rotationSource).toContain("setCurrentRoundIndex(nextRoundIndex)");
    expect(rotationSource).toContain("canEnterNextRound(completedRoundNumbers");
    expect(rotationSource).toContain("createSmartRotationSchedule(checkedInPlayers, revision");
    expect(rotationSource).toContain("本輪輪休：{round.restingPlayers.map((player) => player.name).join");
    expect(rotationSource).toContain("上一輪輪休者已重新加入上場名單。");
  });

  it("活動結束摘要與球友資料畫面連接至正式活動資料，不會讀取示範 NPC", () => {
    expect(activityCompleteSource).toContain('testID="activity-complete-home-button"');
    expect(activityCompleteSource).toContain('testID="view-player-directory-button"');
    expect(activityCompleteSource).toContain('router.push("/player-directory" as never)');
    expect(playerDirectorySource).toContain("savedPlayers");
    expect(playerDirectorySource).toContain("addSavedPlayerToActivity");
    expect(activityCompleteSource).not.toContain("createDemoPlayers");
    expect(playerDirectorySource).not.toContain("createDemoPlayers");
  });

  it("三個頁面均保留底部安全區與可捲動內容，主要操作使用大型觸控範圍", () => {
    expect(mobileScreenSources.every((source) => source.includes('<ScreenContainer edges={["top", "bottom", "left", "right"]}>'))).toBe(true);
    expect(mobileScreenSources.every((source) => source.includes("<ScrollView"))).toBe(true);
    expect(homeSource).toContain("minHeight: 62");
    expect(groupingSource).toContain("minHeight: 60");
    expect(rotationSource).toContain("minHeight: 62");
    expect(mobileScreenSources.every((source) => !source.includes('position: "absolute"'))).toBe(true);
  });
});
