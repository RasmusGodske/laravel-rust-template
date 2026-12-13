/**
 * Waits for something to be in the page (a popup's panel, a menu item, a control drawn again) by the page's own events,
 * never by the clock: it looks once at once, then again each time the page changes (an element added, removed or changed,
 * a transition or animation ending, a watched element taking a size), and once more when it gives up. The give-up limit
 * only ends a wait for something that never comes; it is never how the wait decides it is done.
 */

interface UntilFoundOptions {
    /** The document the wait watches: the page's, handed in (a component never reaches for the global). */
    document: Document;
    /** An aborted signal ends the wait at once (null) and leaves nothing listening, for a caller that is gone. */
    signal?: AbortSignal;
    /**
     * The element whose size to watch while the wait goes on: for something that is in the page but has no place on it
     * yet, which can take one without any change to the page's markup (a style sheet, a parent's layout).
     */
    resizeOf?: () => Element | null;
}

const PAGE_CHANGES: MutationObserverInit = { childList: true, subtree: true, attributes: true, characterData: true };

export function waitUntilFoundInPage<T>(find: () => T | null, giveUpMilliseconds: number, options: UntilFoundOptions): Promise<T | null> {
    const { signal, resizeOf, document } = options;
    if (signal?.aborted) return Promise.resolve(null);
    const foundAtOnce = find();
    if (foundAtOnce) return Promise.resolve(foundAtOnce);

    return new Promise<T | null>(resolve => {
        let done = false;
        let sizedElement: Element | null = null;
        const pageObserver = new MutationObserver(() => lookAgain());
        const sizeObserver = resizeOf && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => lookAgain()) : null;
        const giveUpTimer = setTimeout(() => finish(find()), giveUpMilliseconds);
        const lookAgainOnEvent = (): void => lookAgain();
        const abort = (): void => finish(null);

        function finish(found: T | null): void {
            if (done) return;
            done = true;
            clearTimeout(giveUpTimer);
            pageObserver.disconnect();
            sizeObserver?.disconnect();
            document.removeEventListener('transitionend', lookAgainOnEvent, true);
            document.removeEventListener('animationend', lookAgainOnEvent, true);
            signal?.removeEventListener('abort', abort);
            resolve(found);
        }

        function watchSize(): void {
            if (!sizeObserver || !resizeOf) return;
            const element = resizeOf();
            if (element === sizedElement) return;
            if (sizedElement) sizeObserver.unobserve(sizedElement);
            sizedElement = element;
            if (element) sizeObserver.observe(element);
        }

        function lookAgain(): void {
            if (done) return;
            const found = find();
            if (found) {
                finish(found);
                return;
            }
            watchSize();
        }

        pageObserver.observe(document.documentElement, PAGE_CHANGES);
        document.addEventListener('transitionend', lookAgainOnEvent, true);
        document.addEventListener('animationend', lookAgainOnEvent, true);
        signal?.addEventListener('abort', abort, { once: true });
        watchSize();
    });
}
