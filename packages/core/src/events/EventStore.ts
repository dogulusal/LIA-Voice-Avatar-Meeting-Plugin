import type { Clock } from "../time/Clock";
import type { DomainEvent } from "./domain-events";

export class EventStore {
  private events: DomainEvent[] = [];

  constructor(private readonly clock: Clock) {}

  append(event: DomainEvent): void {
    this.events.push(event);
  }

  appendWithTs<T extends DomainEvent>(event: Omit<T, "ts">): void {
    this.append({ ...event, ts: this.clock.now() } as T);
  }

  all(): readonly DomainEvent[] {
    return [...this.events];
  }

  byType<T extends DomainEvent["type"]>(type: T): readonly Extract<DomainEvent, { type: T }>[] {
    return this.events.filter((e): e is Extract<DomainEvent, { type: T }> => e.type === type);
  }

  toJSON(): string {
    return JSON.stringify(this.events);
  }

  /** @internal Trusted input only — caller must ensure valid DomainEvent[] shape. */
  load(events: DomainEvent[]): void {
    this.events = [...events];
  }

  clear(): void {
    this.events = [];
  }
}
