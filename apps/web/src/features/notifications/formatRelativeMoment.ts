const MINUTE_MS = 60_000;
const HOUR_MINUTES = 60;
const DAY_HOURS = 24;

export function formatRelativeMoment(moment: string, now: number) {
  const minutes = Math.floor((now - new Date(moment).getTime()) / MINUTE_MS);
  if (minutes < 1) return "agora";
  if (minutes < HOUR_MINUTES) return `há ${minutes} min`;
  const hours = Math.floor(minutes / HOUR_MINUTES);
  if (hours < DAY_HOURS) return `há ${hours} h`;
  const days = Math.floor(hours / DAY_HOURS);
  return days === 1 ? "há 1 dia" : `há ${days} dias`;
}
