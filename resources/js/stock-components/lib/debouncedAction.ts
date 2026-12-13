/**
 * A debounced call whose callers all hear how it ended: a search typed letter by letter goes out once typing has paused,
 * and the promise every letter got resolves with what that one call returned.
 */
interface DebouncedAction {
    /** Schedules `call` after the pause, replacing a call still waiting; resolves with what the call that finally runs returned. */
    schedule(call: () => unknown): Promise<unknown>;
    /** Drops a call still waiting, and answers the callers that waited for it with `answer`. */
    cancel(answer?: unknown): void;
}

export function createDebouncedAction(milliseconds: number): DebouncedAction {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let waiting: { resolve: (answer: unknown) => void; reject: (error: unknown) => void }[] = [];

    const settleWaiting = (settle: (caller: (typeof waiting)[number]) => void): void => {
        const callers = waiting;
        waiting = [];
        callers.forEach(settle);
    };

    return {
        schedule(call) {
            if (timer) clearTimeout(timer);

            return new Promise((resolve, reject) => {
                waiting.push({ resolve, reject });
                timer = setTimeout(() => {
                    timer = undefined;
                    let answer: unknown;
                    try {
                        answer = call();
                    } catch (error) {
                        // A call that throws at once rejects every caller that waited for it.
                        settleWaiting(caller => caller.reject(error));

                        return;
                    }
                    settleWaiting(caller => caller.resolve(answer));
                }, milliseconds);
            });
        },
        cancel(answer) {
            if (timer) clearTimeout(timer);
            timer = undefined;
            settleWaiting(caller => caller.resolve(answer));
        },
    };
}
