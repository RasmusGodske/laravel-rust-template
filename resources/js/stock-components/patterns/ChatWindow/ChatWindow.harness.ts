import { fireEvent, render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h, nextTick, reactive } from 'vue';
import { vi } from 'vitest';
import { ChatWindow } from './index';
import type { ChatMessageData } from './index';

/**
 * Test harness for `ChatWindow` — the component-test analogue of a Pest page
 * object. `ChatWindow` is mounted directly as the render root (no v-model,
 * unlike ChatComposer), so `utils.emitted()` sees its emits directly —
 * same precedent as ChatMessage.harness.ts.
 */
interface ChatWindowHarness extends RenderResult {
    messageRows(): HTMLElement[];
    composerTextarea(): HTMLElement | null;
    composerSendButton(): HTMLElement | null;
    typeAndSend(text: string): Promise<void>;
}

function chatWindowApi(utils: RenderResult): ChatWindowHarness {
    const scope = () => utils.container as HTMLElement;

    return {
        ...utils,
        messageRows: () => Array.from(scope().querySelectorAll('[data-slot="message"]')),
        composerTextarea: () => scope().querySelector('[data-slot="chat-composer"] textarea'),
        composerSendButton: () => within(scope()).queryByRole('button', { name: 'Send message' }),
        typeAndSend: async (text: string) => {
            const textarea = scope().querySelector('[data-slot="chat-composer"] textarea') as HTMLElement;
            await fireEvent.update(textarea, text);
            const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
            textarea.dispatchEvent(event);
            await nextTick();
        },
    };
}

interface ChatWindowRenderOptions {
    /** The page's send (`@sendAction`). */
    onSend?: (payload: { text: string }) => unknown;
    messages: ChatMessageData[];
    hasMore?: boolean;
    loadingOlder?: boolean;
    emptyText?: string;
    composer?: boolean;
    slots?: Record<string, unknown>;
}

/** Render ChatWindow — no scroll geometry patched (fine for slot/emit/empty assertions). */
export function renderChatWindow(options: ChatWindowRenderOptions): ChatWindowHarness {
    const { messages, hasMore, loadingOlder, emptyText, composer, slots, onSend } = options;
    return chatWindowApi(
        render(ChatWindow, {
            props: {
                messages,
                ...(hasMore !== undefined && { hasMore }),
                ...(loadingOlder !== undefined && { loadingOlder }),
                ...(emptyText !== undefined && { emptyText }),
                ...(composer !== undefined && { composer }),
                ...(onSend !== undefined && { onSend }),
            },
            slots,
        }),
    );
}

// ── Scroll-geometry rig (loadMore test only) ────────────────────────────────
// happy-dom has no real layout engine (getBoundingClientRect/clientHeight/
// scrollHeight are always zero) — same finding as MessageScroller.harness.ts,
// whose techniques this section reuses directly (virtual 1D stack layout,
// per-instance geometry patches, a polling MutationObserver shim).
//
// UNLIKE that harness, ChatWindow only mounts the MessageScroller family once
// `messages` is non-empty (the #empty/scroller v-if/v-else) — so the FIRST
// message triggers a full fresh mount, and Vue's onMounted cascade (Content
// -> Viewport -> MessageScroller -> Provider, innermost first) runs entirely
// SYNCHRONOUSLY inside that mutation, before this harness gets control back
// to patch any geometry. That first settle attempt is harmless regardless
// (Content's own onMounted fires before Viewport's, so the engine's internal
// `viewport` ref is still null and every settle call bails immediately) —
// but it means geometry must be patched AFTER message #1 exists and BEFORE
// message #2 arrives, then every later message appended through the same
// reliable-mutation-observer path MessageScroller's `appendItem` uses, so
// each one's `scrollToEnd()` (autoScroll's "following-bottom" mode) recomputes
// off patched (live) viewport geometry instead of a stale/zeroed snapshot.

class PollingMutationObserver {
    private readonly callback: MutationCallback;
    private intervalId: ReturnType<typeof setInterval> | null = null;
    private lastChildCount = 0;
    private target: Element | null = null;

    constructor(callback: MutationCallback) {
        this.callback = callback;
    }

    observe(target: Node): void {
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

/** Install the polling shim once per test module — see the section header above. */
function installReliableMutationObserver(): void {
    if (reliableMutationObserverInstalled) return;
    reliableMutationObserverInstalled = true;
    vi.stubGlobal('MutationObserver', PollingMutationObserver);
}

interface RigItem {
    id: string;
    height: number;
}

class ChatWindowScrollRig {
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
    const rect = { x: 0, y: 0, width: 0, height: 0, top: 0, right: 0, bottom: 0, left: 0, ...partial };
    return { ...rect, toJSON: () => rect } as DOMRect;
}

interface ChatWindowScrollHarness extends RenderResult {
    rig: ChatWindowScrollRig;
    viewport: () => HTMLElement;
    scrollTop: () => number;
    /** Append a message with the given (virtual) pixel height, waiting for the engine to settle. */
    appendMessage: (message: ChatMessageData, opts?: { height?: number }) => Promise<void>;
    userScroll: (scrollTop: number) => Promise<void>;
    waitFor: <T>(assertion: () => T, timeout?: number) => Promise<T>;
    /** Count of `@loadMore` emits — ChatWindow is mounted as a CHILD of this harness's
     * reactive-messages wrapper, so VTU's `wrapper.emitted()` (root-scoped) can't see them;
     * captured directly via an `onLoadMore` callback prop instead (ChatComposer.harness.ts precedent). */
    loadMoreCount: () => number;
}

/** Render an initially-empty ChatWindow with scroll geometry patched, for scroll-dependent (loadMore) assertions. */
export function renderChatWindowWithScroll(options: { hasMore?: boolean; loadingOlder?: boolean; clientHeight?: number }): ChatWindowScrollHarness {
    installReliableMutationObserver();

    const { hasMore, loadingOlder, clientHeight = 300 } = options;
    const rig = new ChatWindowScrollRig();
    rig.clientHeight = clientHeight;

    const messages = reactive<ChatMessageData[]>([]);
    let loadMoreCalls = 0;

    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    h(ChatWindow, {
                        messages: messages as ChatMessageData[],
                        ...(hasMore !== undefined && { hasMore }),
                        ...(loadingOlder !== undefined && { loadingOlder }),
                        onLoadMore: () => {
                            loadMoreCalls += 1;
                        },
                    });
            },
        }),
    );

    const root = utils.container as HTMLElement;
    const viewport = () => root.querySelector('[data-slot="message-scroller-viewport"]') as HTMLElement;
    const content = () => root.querySelector('[data-slot="message-scroller-content"]') as HTMLElement;

    let geometryInstalled = false;
    let mutationCount = 0;
    let mutationCounter: MutationObserver | null = null;

    function installViewportGeometry() {
        const vp = viewport();
        Object.defineProperty(vp, 'clientHeight', { configurable: true, get: () => rig.clientHeight });
        Object.defineProperty(vp, 'scrollHeight', { configurable: true, get: () => rig.scrollHeight() });
        vi.spyOn(vp, 'getBoundingClientRect').mockImplementation(() =>
            domRect({ top: 0, bottom: rig.clientHeight, height: rig.clientHeight, width: 400, right: 400 }),
        );
    }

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

    async function waitForMutationCount(target: number, timeoutMs = 4000): Promise<void> {
        await vi.waitFor(
            () => {
                if (mutationCount < target) throw new Error(`mutationCount ${mutationCount} < ${target}`);
            },
            { timeout: timeoutMs, interval: 10 },
        );
    }

    async function appendMessage(message: ChatMessageData, opts: { height?: number } = {}): Promise<void> {
        rig.items.push({ id: message.id, height: opts.height ?? 100 });
        const wasEmpty = messages.length === 0;
        const expectedMutationCount = geometryInstalled ? mutationCount + 1 : 0;
        messages.push(message);
        await nextTick();

        if (wasEmpty) {
            // The empty -> scroller swap just mounted the whole family fresh —
            // geometry can only be patched now that the elements exist. See
            // this section's header comment for why the settle this caused is
            // harmless to have missed.
            installViewportGeometry();
            installItemGeometry(message.id);
            geometryInstalled = true;
            mutationCounter = new MutationObserver(mutations => {
                mutationCount += mutations.length;
            });
            mutationCounter.observe(content(), { childList: true });
            return;
        }

        installItemGeometry(message.id);
        await waitForMutationCount(expectedMutationCount);
    }

    async function userScroll(scrollTop: number): Promise<void> {
        await fireEvent.wheel(viewport());
        viewport().scrollTop = scrollTop;
        await fireEvent.scroll(viewport());
        await nextTick();
    }

    return {
        ...utils,
        rig,
        viewport,
        scrollTop: () => viewport().scrollTop,
        appendMessage,
        userScroll,
        waitFor,
        loadMoreCount: () => loadMoreCalls,
    };
}
