const PAD_LENGTH = 2;
const pad = (value: number) => String(value).padStart(PAD_LENGTH, "0");

export function formatFailureDate(iso: string) {
  const date = new Date(iso);
  const day = `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
  return `${day} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
