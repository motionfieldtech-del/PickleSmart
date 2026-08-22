export type AttendanceState = {
  isJoined: boolean;
  participantCount: number;
};

export const initialAttendance: AttendanceState = {
  isJoined: false,
  participantCount: 12,
};

export function toggleAttendance(attendance: AttendanceState): AttendanceState {
  return {
    isJoined: !attendance.isJoined,
    participantCount: attendance.isJoined
      ? Math.max(attendance.participantCount - 1, 0)
      : attendance.participantCount + 1,
  };
}
