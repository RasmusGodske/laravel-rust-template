import { defineComponent, h, nextTick, reactive } from 'vue';
import { fireEvent, render } from '@testing-library/vue';
import { vi } from 'vitest';
import {
    MessageScroller,
    MessageScrollerButton,
    MessageScrollerContent,
    MessageScrollerItem,
    MessageScrollerProvider,
    MessageScrollerViewport,
    useMessageScroller,
    useMessageScrollerScrollable,
} from './index';
import type { MessageScrollerProviderProps, MessageScrollerScrollOptions } from './index';

/**
 * Test harness for the MessageScroller pattern (page-object analogue).
 *
 * Geometry strategy — happy-dom implements `IntersectionObserver` and
 * `ResizeObserver` as constructors that never fire a real callback, and
 * `getBoundingClientRect`/`clientHeight`/`scrollHeight` are always zero (no
 * real layout engine). So this harness fakes a virtual 1D stack layout
 * (fixed item heights, zero gap/padding — `getComputedStyle` returns empty
 * strings under happy-dom regardless, so gap/padding always resolve to 0 in
 * the real engine too) and patches `getBoundingClientRect`/`clientHeight`/
 * `scrollHeight` per-instance to read it.
 *
 * MUTATIONOBSERVER — NOT JUST SLOW, UNRELIABLE (found + fixed across three
 * rounds of review; read this before touching the settle logic):
 *
 * `MessageScrollerContent` detects new/removed items via a native
 * `MutationObserver`. Under happy-dom in this environment, that primitive is
 * not merely macrotask-delayed (the original assumption) — measured directly,
 * a harness-owned `MutationObserver` on the SAME node, with a 4-second
 * per-mutation timeout, still occasionally never fired at all. That rules out
 * every "detect completion from outside" strategy this file tried, in order:
 *   1. Poll `scrollTop` for "no change across N checks" — ambiguous with
 *      "hasn't started yet"; converges on a stale value.
 *   2. A harness-owned `MutationObserver` as a one-shot completion signal —
 *      same unreliable primitive, one layer removed.
 *   3. A monotonic mutation COUNTER polled via `vi.waitFor` — fixes ordering
 *      (a stale callback firing late can no longer stomp a later action) but
 *      still depends on the same observer eventually firing, which it
 *      sometimes doesn't.
 *
 * The actual fix: don't depend on happy-dom's native `MutationObserver` at
 * all. `installReliableMutationObserver()` below replaces the global with a
 * `setInterval`-based polling shim for the lifetime of this module — a
 * primitive `MessageScrollerContent`'s callback doesn't care about (it
 * ignores its arguments entirely, calling `handleContentChange()`
 * unconditionally; see the vendored source) — so both the engine's internal
 * observer and this harness's own bookkeeping now run on a mechanism that is
 * reliable by construction (a `setInterval` either fires or the process is
 * dead), not one more attempt to out-wait an unreliable one.
 */

/**
 * A `MutationObserver` shim that polls `target.children.length` on a
 * `setInterval` instead of relying on native browser mutation-observation
 * internals. `MessageScrollerContent`'s callback (and everything else in the
 * engine) ignores the `MutationRecord[]` argument's contents — it only cares
 * that "something changed" fired — so a coarse child-count comparison is a
 * faithful enough substitute for `{ childList: true }` observation, which is
 * the only mode this codebase uses.
 */
class PollingMutationObserver {
    private readonly callback: MutationCallback;
    private intervalId: ReturnType<typeof setInterval> | null = null;
    private lastChildCount = 0;
    private target: Element | null = null;

    constructor(callback: MutationCallback) {
        this.callback = callback;
    }

    observe(target: Node, _options?: MutationObserverInit): void {
        const element = target as Element;
        this.target = element;
        this.lastChildCount = element.children.length;
        this.intervalId = setInterval(() => {
            if (!this.target) return;
            const count = this.target.children.length;
            if (count !== this.lastChildCount) {
                this.lastChildCount = count;
                this.callback([{ type: 'childList' } as MutationRecord], this as unknown as MutationObserver);
            }
        }, 10);
    }

    disconnect(): void {
        if (this.intervalId !== null) clearInterval(this.intervalId);
        this.intervalId = null;
        this.target = null;
    }

    takeRecords(): MutationRecord[] {
        return [];
    }
}

let reliableMutationObserverInstalled = false;

/** Install the polling shim once per test module — see the file header. */
function installReliableMutationObserver(): void {
    if (reliableMutationObserverInstalled) return;
    reliableMutationObserverInstalled = true;
    vi.stubGlobal('MutationObserver', PollingMutationObserver);
}

interface RigItem {
    id: string;
    height: number;
}

class ScrollerRig {
    clientHeight = 300;
    items: RigItem[] = [];

    itemTop(id: string): number {
        let top = 0;
        for (const item of this.items) {
            if (item.id === id) return top;
            top += item.height;
        }
        return top;
    }

    contentHeight(): number {
        return this.items.reduce((sum, item) => sum + item.height, 0);
    }

    scrollHeight(): number {
        return Math.max(this.clientHeight, this.contentHeight());
    }

    maxScrollTop(): number {
        return Math.max(0, this.scrollHeight() - this.clientHeight);
    }
}

function domRect(partial: Partial<DOMRect>): DOMRect {
    const rect = {
        x: 0,
        y: 0,
        width: 0,
        height: 0,
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        ...partial,
    };
    return { ...rect, toJSON: () => rect } as DOMRect;
}

interface ScrollerHarnessOptions extends MessageScrollerProviderProps {
    clientHeight?: number;
}

interface ScrollerHarness {
    viewport: () => HTMLElement;
    rig: ScrollerRig;
    scrollTop: () => number;
    setScrollTop: (value: number) => void;
    /** Append an item with the given (virtual) pixel height, waiting for the engine to observe it. */
    appendItem: (id: string, opts?: { height?: number; scrollAnchor?: boolean }) => Promise<void>;
    /** Prepend an item with the given (virtual) pixel height, waiting for the engine to observe it. */
    prependItem: (id: string, opts?: { height?: number; scrollAnchor?: boolean }) => Promise<void>;
    /** Dispatch a wheel + scroll event, as a real reader-scroll would. */
    userScroll: (scrollTop: number) => Promise<void>;
    scrollToEnd: (opts?: { behavior?: ScrollBehavior }) => void;
    scrollToStart: (opts?: { behavior?: ScrollBehavior }) => void;
    scrollToMessage: (messageId: string, opts?: MessageScrollerScrollOptions) => void;
    jumpButtonActive: (direction: 'start' | 'end') => boolean;
    /**
     * Poll `assertion` until it stops throwing (or `timeout` elapses), then
     * return its value. Defense in depth on top of `appendItem`/`prependItem`
     * already waiting for the engine to observe the mutation.
     */
    waitFor: <T>(assertion: () => T, timeout?: number) => Promise<T>;
}

export function mountScroller(options: ScrollerHarnessOptions = {}): ScrollerHarness {
    installReliableMutationObserver();

    const { clientHeight = 300, ...providerProps } = options;
    const rig = new ScrollerRig();
    rig.clientHeight = clientHeight;

    const items = reactive<{ id: string; scrollAnchor: boolean }[]>([]);
    const captured: {
        scrollToEnd?: ReturnType<typeof useMessageScroller>['scrollToEnd'];
        scrollToStart?: ReturnType<typeof useMessageScroller>['scrollToStart'];
        scrollToMessage?: ReturnType<typeof useMessageScroller>['scrollToMessage'];
    } = {};

    const Capture = defineComponent({
        setup() {
            Object.assign(captured, useMessageScroller());
            // scrollable is captured for potential direct assertions, but the
            // acceptance criteria speak in terms of the rendered jump button,
            // so tests assert via the DOM (data-active) instead of this.
            useMessageScrollerScrollable();
            return () => null;
        },
    });

    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    h(
                        MessageScrollerProvider,
                        { ...providerProps },
                        {
                            default: () => [
                                h(Capture),
                                h(
                                    MessageScroller,
                                    { class: `h-[${clientHeight}px]` },
                                    {
                                        default: () => [
                                            h(
                                                MessageScrollerViewport,
                                                {},
                                                {
                                                    default: () =>
                                                        h(
                                                            MessageScrollerContent,
                                                            {},
                                                            {
                                                                default: () =>
                                                                    items.map(item =>
                                                                        h(
                                                                            MessageScrollerItem,
                                                                            {
                                                                                key: item.id,
                                                                                messageId: item.id,
                                                                                scrollAnchor: item.scrollAnchor,
                                                                            },
                                                                            { default: () => item.id },
                                                                        ),
                                                                    ),
                                                            },
                                                        ),
                                                },
                                            ),
                                            h(MessageScrollerButton, { direction: 'end' }),
                                            h(MessageScrollerButton, { direction: 'start' }),
                                        ],
                                    },
                                ),
                            ],
                        },
                    );
            },
        }),
    );

    const root = utils.container as HTMLElement;
    const viewport = () => root.querySelector('[data-slot="message-scroller-viewport"]') as HTMLElement;
    const content = () => root.querySelector('[data-slot="message-scroller-content"]') as HTMLElement;

    // ── Mutation ordering ────────────────────────────────────────────────
    // `appendItem`/`prependItem` must not return before the engine's own
    // (now reliable, polling-shimmed) observer has run `handleContentChange`
    // for THAT specific mutation — otherwise a later test action (e.g.
    // `userScroll`) could run first, and a still-pending callback for an
    // earlier append could fire afterwards and stomp on it. A harness-owned
    // observer counting childList mutations, polled via `vi.waitFor` for the
    // counter to reach the expected target, gives a real, ordered signal.
    let mutationCount = 0;
    const mutationCounter = new MutationObserver(mutations => {
        mutationCount += mutations.length;
    });
    mutationCounter.observe(content(), { childList: true });

    async function waitForMutationCount(target: number, timeoutMs = 4000): Promise<void> {
        await vi.waitFor(
            () => {
                if (mutationCount < target) throw new Error(`mutationCount ${mutationCount} < ${target}`);
            },
            { timeout: timeoutMs, interval: 10 },
        );
    }

    // ── Geometry patching ────────────────────────────────────────────────
    // Per-instance spies (not prototype-wide), so only the elements this rig
    // knows about get fake geometry; everything else keeps happy-dom's
    // real (zeroed) behavior.

    function installViewportGeometry() {
        const vp = viewport();
        Object.defineProperty(vp, 'clientHeight', {
            configurable: true,
            get: () => rig.clientHeight,
        });
        Object.defineProperty(vp, 'scrollHeight', {
            configurable: true,
            get: () => rig.scrollHeight(),
        });
        vi.spyOn(vp, 'getBoundingClientRect').mockImplementation(() =>
            domRect({ top: 0, bottom: rig.clientHeight, height: rig.clientHeight, width: 400, right: 400 }),
        );
    }
    installViewportGeometry();

    function installItemGeometry(id: string) {
        const el = root.querySelector(`[data-message-id="${id}"]`) as HTMLElement | null;
        if (!el) return;
        vi.spyOn(el, 'getBoundingClientRect').mockImplementation(() => {
            const item = rig.items.find(i => i.id === id);
            const height = item?.height ?? 0;
            const top = rig.itemTop(id) - viewport().scrollTop;
            return domRect({ top, bottom: top + height, height, width: 400, right: 400 });
        });
    }

    function waitFor<T>(assertion: () => T, timeout = 4000): Promise<T> {
        return vi.waitFor(assertion, { timeout, interval: 10 });
    }

    async function appendItem(id: string, opts: { height?: number; scrollAnchor?: boolean } = {}): Promise<void> {
        rig.items.push({ id, height: opts.height ?? 100 });
        const expectedMutationCount = mutationCount + 1;
        items.push({ id, scrollAnchor: opts.scrollAnchor ?? false });
        await nextTick();
        installItemGeometry(id);
        await waitForMutationCount(expectedMutationCount);
    }

    async function prependItem(id: string, opts: { height?: number; scrollAnchor?: boolean } = {}): Promise<void> {
        rig.items.unshift({ id, height: opts.height ?? 100 });
        const expectedMutationCount = mutationCount + 1;
        items.unshift({ id, scrollAnchor: opts.scrollAnchor ?? false });
        await nextTick();
        installItemGeometry(id);
        await waitForMutationCount(expectedMutationCount);
    }

    async function userScroll(scrollTop: number): Promise<void> {
        await fireEvent.wheel(viewport());
        viewport().scrollTop = scrollTop;
        await fireEvent.scroll(viewport());
        await nextTick();
    }

    return {
        viewport,
        rig,
        scrollTop: () => viewport().scrollTop,
        setScrollTop: (value: number) => {
            viewport().scrollTop = value;
        },
        appendItem,
        prependItem,
        userScroll,
        scrollToEnd: opts => captured.scrollToEnd?.(opts),
        scrollToStart: opts => captured.scrollToStart?.(opts),
        scrollToMessage: (messageId, opts) => captured.scrollToMessage?.(messageId, opts),
        jumpButtonActive: direction => {
            const btn = root.querySelector(`[data-part="message-scroller-button"][data-direction="${direction}"]`);
            return btn?.getAttribute('data-active') === 'true';
        },
        waitFor,
    };
}
