import axios, { AxiosError } from 'axios';

const MIN_INTERVAL_MS = 600; // ~1.6 req/sec
const MAX_RETRIES = 4;
const BASE_BACKOFF_MS = 500;
const MAX_BACKOFF_MS = 8000;

let lastRequestAt = 0;
let queueTail: Promise<unknown> = Promise.resolve();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function throttleGate(): Promise<void> {
  const now = Date.now();
  const elapsed = now - lastRequestAt;
  if (elapsed < MIN_INTERVAL_MS) {
    await sleep(MIN_INTERVAL_MS - elapsed);
  }
  lastRequestAt = Date.now();
}

function isRetryable(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false;
  const axiosError = error as AxiosError;
  if (!axiosError.response) return true; // network error
  const status = axiosError.response.status;
  return status === 429 || status >= 500;
}

async function fetchWithRetry<T>(url: string): Promise<T> {
  let attempt = 0;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    try {
      await throttleGate();
      const response = await axios.get<T>(url, { timeout: 15000 });
      return response.data;
    } catch (error) {
      if (attempt >= MAX_RETRIES || !isRetryable(error)) {
        throw error;
      }
      const backoff = Math.min(BASE_BACKOFF_MS * 2 ** attempt, MAX_BACKOFF_MS);
      const jitter = Math.random() * 250;
      await sleep(backoff + jitter);
      attempt += 1;
    }
  }
}

// Serializes all network calls through a single tail promise so the
// min-interval throttle is respected even under concurrent callers.
export function enqueueRequest<T>(url: string): Promise<T> {
  const result = queueTail.then(() => fetchWithRetry<T>(url));
  // Swallow rejection on the tail itself so one failed request doesn't
  // poison the queue for subsequent callers.
  queueTail = result.catch(() => undefined);
  return result;
}
