import { describe, expect, it } from "vitest";

import { initialAttendance, toggleAttendance } from "../lib/attendance";

describe("活動參加狀態", () => {
  it("加入活動時會更新報名狀態並增加人數", () => {
    expect(toggleAttendance(initialAttendance)).toEqual({
      isJoined: true,
      participantCount: 13,
    });
  });

  it("取消參加時不會讓人數低於零", () => {
    expect(toggleAttendance({ isJoined: true, participantCount: 0 })).toEqual({
      isJoined: false,
      participantCount: 0,
    });
  });
});
