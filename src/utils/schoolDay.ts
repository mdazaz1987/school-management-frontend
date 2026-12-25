export const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export const clock = (total: number) => `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;

interface Hours {
  workingStartTime?: string;
  workingEndTime?: string;
  defaultBreakStartTime?: string;
  defaultBreakEndTime?: string;
}

/** Fills the hours of the school with lessons of one length, around the break. Empty when the hours are not set. */
export function schoolDay(hours: Hours | null | undefined, lessonMinutes: number): { startTime: string; endTime: string; isBreak: boolean }[] {
  if (!hours?.workingStartTime || !hours.workingEndTime || !(lessonMinutes >= 10)) return [];
  const end = minutes(hours.workingEndTime);
  const pause = hours.defaultBreakStartTime && hours.defaultBreakEndTime && hours.defaultBreakStartTime < hours.defaultBreakEndTime
    ? [minutes(hours.defaultBreakStartTime), minutes(hours.defaultBreakEndTime)] : null;
  const day = [];
  let now = minutes(hours.workingStartTime);
  while (now + lessonMinutes <= end) {
    if (pause && now < pause[1] && now + lessonMinutes > pause[0]) {
      day.push({ startTime: clock(pause[0]), endTime: clock(pause[1]), isBreak: true });
      now = pause[1];
    } else {
      day.push({ startTime: clock(now), endTime: clock(now + lessonMinutes), isBreak: false });
      now += lessonMinutes;
    }
  }
  return day;
}
