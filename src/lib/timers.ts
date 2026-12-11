// Timer functions of the adapter instance. js-controller clears the timers of
// an adapter when it stops, so the library code takes them from the adapter
// (`this.setTimeout`, `this.clearTimeout`, `this.delay`) instead of using the
// global ones. The adapter itself fulfils this interface.
export interface AdapterTimers {
    setTimeout: (callback: () => void, ms: number) => ioBroker.Timeout | undefined;
    clearTimeout: (timer: ioBroker.Timeout | undefined) => void;
    delay: (ms: number) => Promise<void>;
}
