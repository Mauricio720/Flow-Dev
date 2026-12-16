const LOCALE = "pt-BR";
const TODAY_LABEL = "hoje";
const TOMORROW_LABEL = "amanhã";
const FAILURE_PREFIX = "Não foi possível atualizar";

type Failure = { failedAt: string | null; failure: string | null };

function twoDigits(value: number) {
  return String(value).padStart(2, "0");
}

export function clockTime(date: Date) {
  return `${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}`;
}

export function dayMonth(date: Date) {
  return `${twoDigits(date.getDate())}/${twoDigits(date.getMonth() + 1)}`;
}

function isSameDay(left: Date, right: Date) {
  return left.toDateString() === right.toDateString();
}

function dayAfter(date: Date) {
  const next = new Date(date);
  next.setDate(next.getDate() + 1);
  return next;
}

function resetDayText(date: Date, now: Date) {
  if (isSameDay(date, now)) return TODAY_LABEL;
  if (isSameDay(date, dayAfter(now))) return TOMORROW_LABEL;
  return `${new Intl.DateTimeFormat(LOCALE, { weekday: "short" }).format(date)}, ${dayMonth(date)}`;
}

export function formatResetsAt(resetsAt: string | null, now: Date) {
  if (!resetsAt) return null;
  const date = new Date(resetsAt);
  return `${resetDayText(date, now)} às ${clockTime(date)}`;
}

export function formatSpokenResetsAt(resetsAt: string | null) {
  if (!resetsAt) return null;
  const date = new Date(resetsAt);
  const day = new Intl.DateTimeFormat(LOCALE, { weekday: "long", day: "numeric", month: "long" }).format(date);
  return `${day}, às ${clockTime(date)}`;
}

export function formatReadAt(readAt: string, now: Date) {
  const date = new Date(readAt);
  return isSameDay(date, now) ? `Lido às ${clockTime(date)}` : `Lido em ${dayMonth(date)} às ${clockTime(date)}`;
}

export function formatFailure({ failedAt, failure }: Failure, now: Date) {
  if (!failedAt) return null;
  const date = new Date(failedAt);
  const when = isSameDay(date, now) ? `às ${clockTime(date)}` : `em ${dayMonth(date)} às ${clockTime(date)}`;
  return `${FAILURE_PREFIX} ${when}: ${failure}`;
}
