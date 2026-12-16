export type SimulationEventMap = {
  disqualified: { reason: string; timeElapsed: number };
  buckedOff: { reason: string; timeElapsed: number };
  qualifiedRide: { timeElapsed: number };
  dangerZoneChanged: { active: boolean; severity: number };
  moveStarted: { moveName: string; aiState: string };
  reset: undefined;
};

type Listener<T> = (payload: T) => void;

/**
 * Decoupled event dispatcher for simulation lifecycle events
 */
export class EventBus {
  private listeners = new Map<keyof SimulationEventMap, Set<Listener<never>>>();

  on<K extends keyof SimulationEventMap>(
    event: K,
    listener: Listener<SimulationEventMap[K]>,
  ): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(listener as Listener<never>);
    return () => {
      set?.delete(listener as Listener<never>);
    };
  }

  emit<K extends keyof SimulationEventMap>(
    event: K,
    payload: SimulationEventMap[K],
  ): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const listener of set) {
      (listener as Listener<SimulationEventMap[K]>)(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}
