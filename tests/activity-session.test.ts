import { describe, expect, it } from "vitest";

import { canEnterNextRound, createGuestPlayer, createInitialActivitySession, recordCheckIn } from "../lib/activity-session";

describe("V0.2 現場作業狀態", () => {
  it("同一位球員只能記錄一次報到", () => {
    const firstCheckIn = recordCheckIn([], "p01");
    expect(firstCheckIn).toEqual(["p01"]);
    expect(recordCheckIn(firstCheckIn, "p01")).toEqual(["p01"]);
  });

  it("建立新球友時保留既有 Player 欄位，並可寫入共享今日名單與報到 ID", () => {
    const session = createInitialActivitySession();
    const guest = createGuestPlayer(session.todayPlayers, { name: "周球友", skillLevel: 3.5, gender: "男" });
    const todayPlayers = [...session.todayPlayers, guest];
    const checkedInPlayerIds = recordCheckIn(session.checkedInPlayerIds, guest.id);

    expect(todayPlayers).toContainEqual(expect.objectContaining({ id: guest.id, name: "周球友", status: "已報到" }));
    expect(checkedInPlayerIds).toContain(guest.id);
  });

  it("主持人確認完成本輪前，不可進入下一輪", () => {
    expect(canEnterNextRound([], 1)).toBe(false);
    expect(canEnterNextRound([1], 1)).toBe(true);
    expect(canEnterNextRound([4], 4)).toBe(false);
  });

  it("不同輪次必須各自完成確認才可繼續推進", () => {
    expect(canEnterNextRound([1], 2)).toBe(false);
    expect(canEnterNextRound([1, 2], 2)).toBe(true);
  });
});
