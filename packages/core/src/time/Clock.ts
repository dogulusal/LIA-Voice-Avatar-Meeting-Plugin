export interface Clock {
  now(): number;
  setTimeout(fn: () => void, ms: number): void;
}

export class SystemClock implements Clock {
  now(): number {
    return Date.now();
  }

  setTimeout(fn: () => void, ms: number): void {
    globalThis.setTimeout(fn, ms);
  }
}
