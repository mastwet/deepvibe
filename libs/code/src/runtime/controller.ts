import type { UIEvent, UIEventListener, UserCommand } from "./events.js";

export interface RuntimeController {
  start(): Promise<void>;
  stop(): Promise<void>;
  send(command: UserCommand): void;
  onEvent(listener: UIEventListener): () => void;
}

export class EventBus {
  private listeners = new Set<UIEventListener>();

  emit(event: UIEvent): void {
    const stamped =
      event.timestamp === undefined
        ? { ...event, timestamp: Date.now() }
        : event;
    for (const listener of this.listeners) {
      listener(stamped);
    }
  }

  subscribe(listener: UIEventListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
