import { describe, expect, it } from "vitest";
import { telegramConfirmCallback, telegramOptionCallback, telegramOtherCallback } from "./telegramCallbackData";

describe("Telegram callback data", () => {
  it("V-07i builds short option, free-text and confirm callbacks", () => {
    const id = "123e4567-e89b-12d3-a456-426614174000";
    const values = [telegramOptionCallback(id, 3), telegramOtherCallback(id), telegramConfirmCallback(id)];
    expect(values).toEqual([`a:${id}:3`, `o:${id}`, `c:${id}`]);
    expect(values.map((value) => Buffer.byteLength(value, "utf8"))).toEqual([40, 38, 38]);
  });

  it("rejects callback data longer than Telegram's 64-byte limit", () => {
    expect(() => telegramOptionCallback("x".repeat(64), 0)).toThrow("Telegram callback data exceeds 64 bytes");
  });
});
