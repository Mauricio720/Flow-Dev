const DEADLOCK_CODE = "40P01";
const MAX_ATTEMPTS = 5;

const isDeadlock = (error: unknown) => error instanceof Error && "code" in error && error.code === DEADLOCK_CODE;

export async function retryOnDeadlock<T>(run: () => Promise<T>): Promise<T> {
  for (let attempt = 1; attempt < MAX_ATTEMPTS; attempt += 1) {
    try {
      return await run();
    } catch (error) {
      if (!isDeadlock(error)) throw error;
    }
  }
  return run();
}
