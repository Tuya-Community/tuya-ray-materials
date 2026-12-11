export const MILLISECONDS_PER_SECOND = 1_000;
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const MILLISECONDS_PER_MINUTE = MILLISECONDS_PER_SECOND * SECONDS_PER_MINUTE;

/** Charging durations display whole minutes. A device clock ahead of the phone can yield a negative delta. */
export function getDurationParts(durationMs: number) {
  const totalMinutes = Math.floor(Math.max(0, durationMs) / MILLISECONDS_PER_MINUTE);
  return {
    hours: Math.floor(totalMinutes / MINUTES_PER_HOUR),
    minutes: totalMinutes % MINUTES_PER_HOUR,
  };
}
