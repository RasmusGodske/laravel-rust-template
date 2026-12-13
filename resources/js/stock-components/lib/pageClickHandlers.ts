type ClickHandler = (event: MouseEvent) => unknown;

/**
 * Runs the page's click handlers of a link (`@click`, `@click.stop`). The host's link (Inertia's) replaces any `onClick`
 * handed to it with its own, so a link binds this as its capture listener (`:onClickCapture`), which runs before the host's
 * click handling: a `preventDefault` keeps the link from being followed. A `stopPropagation` must not stop the host's own
 * handling on this same anchor, though, and in the capture phase it would: it is held back and applied once the click has
 * been handled here, so it only keeps the click from reaching a row or card around the link.
 */
export function runPageClickHandlers(handlers: ClickHandler | ClickHandler[] | undefined, event: MouseEvent): void {
    const anchor = event.currentTarget as HTMLElement | null;
    let propagationStopped = false;
    event.stopPropagation = () => {
        propagationStopped = true;
    };
    try {
        for (const handler of Array.isArray(handlers) ? handlers : handlers ? [handlers] : []) handler(event);
    } finally {
        // The event's own method again (the instance property only shadowed the prototype's).
        delete (event as { stopPropagation?: unknown }).stopPropagation;
    }
    if (propagationStopped) anchor?.addEventListener('click', later => later.stopPropagation(), { once: true });
}

/**
 * Calls the listener a page bound, or each of the list Vue makes when a parent merges its own in (an SDK trigger clones
 * its own `onClick` onto the control it is handed), and gives back the first answer: a promise keeps the SDK's button
 * pending until it settles. A control that hands the SDK this one function, and not the list, is what the SDK can call.
 */
export function callListeners(listener: unknown, ...args: unknown[]): unknown {
    const listeners = Array.isArray(listener) ? listener : listener ? [listener] : [];
    let first: unknown;
    for (const call of listeners as ((...parameters: unknown[]) => unknown)[]) {
        const answer = call(...args);
        first ??= answer;
    }

    return first;
}
