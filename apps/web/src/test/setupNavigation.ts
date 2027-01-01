import { vi } from "vitest";

vi.mock("next/navigation", () => {
  const router = { push: vi.fn(), replace: vi.fn(), refresh: vi.fn() };
  const redirect = vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT ${path}`);
  });
  return { useRouter: () => router, redirect };
});

