export interface Clock {
  now(): number;
  setTimeout(fn: () => void, ms: number): ReturnType<typeof globalThis.setTimeout>;
  clearTimeout(id: ReturnType<typeof globalThis.setTimeout>): void;
}

export class SystemClock implements Clock {
  now(): number {
    return Date.now();
  }

  setTimeout(fn: () => void, ms: number): ReturnType<typeof globalThis.setTimeout> {
    return globalThis.setTimeout(fn, ms);
  }

  clearTimeout(id: ReturnType<typeof globalThis.setTimeout>): void {
    globalThis.clearTimeout(id);
  }
}
