const TELEGRAM_CALLBACK_LIMIT_BYTES = 64;

export function telegramOptionCallback(messageRowId: string, index: number) {
  return fitCallback(`a:${messageRowId}:${index}`);
}

export function telegramOtherCallback(messageRowId: string) {
  return fitCallback(`o:${messageRowId}`);
}

export function telegramConfirmCallback(messageRowId: string) {
  return fitCallback(`c:${messageRowId}`);
}

function fitCallback(value: string) {
  if (Buffer.byteLength(value, "utf8") > TELEGRAM_CALLBACK_LIMIT_BYTES) throw new Error("Telegram callback data exceeds 64 bytes");
  return value;
}
