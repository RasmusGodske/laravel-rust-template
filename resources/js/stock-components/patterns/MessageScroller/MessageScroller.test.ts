import { afterAll, describe, expect, it, vi } from 'vitest';
import { mountScroller } from './MessageScroller.harness';

/**
 * MessageScroller behavior tests — the four scroll behaviors it promises
 * (pinned to the newest, released on scroll up, the jump button, older messages loaded at the top), asserted as terminal observables (scroll position, jump-button
 * visibility), never internal state-machine mode names.
 *
 * `mountScroller()` replaces the global `MutationObserver` with a reliable
 * polling shim for this file's duration (happy-dom's native one proved
 * genuinely unreliable, not just slow — see `MessageScroller.harness.ts`'s
 * header comment for the full investigation across three review rounds).
 * `afterAll` restores it so the stub doesn't leak to other test files
 * sharing this worker.
 */

afterAll(() => {
    vi.unstubAllGlobals();
});

describe('MessageScroller', () => {
    describe('autoScroll pinned to bottom', () => {
        it('stays at the live edge when a new item is appended', async () => {
            const h = mountScroller({ autoScroll: true, clientHeight: 300 });
            await h.appendItem('m1', { height: 200 });
            await h.appendItem('m2', { height: 200 });
            await h.appendItem('m3', { height: 200 });

            // Content (600px) overflows the 300px viewport — pinned to bottom.
            await h.waitFor(() => expect(h.scrollTop()).toBe(h.rig.maxScrollTop()));

            await h.appendItem('m4', { height: 200 });

            // The live edge moved (more content); still pinned to it.
            await h.waitFor(() => expect(h.scrollTop()).toBe(h.rig.maxScrollTop()));
            // Pinned to the live edge means there's nothing further to jump to.
            await h.waitFor(() => expect(h.jumpButtonActive('end')).toBe(false));
        });
    });

    describe('reader scrolled up', () => {
        it('keeps the viewport position unchanged and shows the jump button when a new item is appended', async () => {
            const h = mountScroller({ autoScroll: true, clientHeight: 300 });
            await h.appendItem('m1', { height: 200 });
            await h.appendItem('m2', { height: 200 });
            await h.appendItem('m3', { height: 200 });
            await h.waitFor(() => expect(h.scrollTop()).toBe(h.rig.maxScrollTop())); // starts pinned

            // Reader scrolls up, away from the live edge.
            await h.userScroll(0);
            await h.waitFor(() => expect(h.jumpButtonActive('end')).toBe(true));

            const scrollTopBeforeAppend = h.scrollTop();
            await h.appendItem('m4', { height: 200 });

            // Position untouched — the engine must not fight the reader.
            // Free-scrolling mode never touches scrollTop for a plain
            // append, so this holds regardless of engine processing timing
            // (no waitFor needed — there is no "wrong intermediate value"
            // this could transiently read).
            expect(h.scrollTop()).toBe(scrollTopBeforeAppend);
            // More content is now below the fold than before — already true
            // pre-append (we're scrolled up), stays true after; no transition
            // to race against.
            expect(h.jumpButtonActive('end')).toBe(true);
        });
    });

    describe('prepend above with preserveScrollOnPrepend', () => {
        it('keeps the visible item at the same screen position (no jump)', async () => {
            const h = mountScroller({
                autoScroll: false,
                defaultScrollPosition: 'start',
                clientHeight: 300,
            });
            await h.appendItem('m1', { height: 200 });
            await h.appendItem('m2', { height: 200 });
            await h.appendItem('m3', { height: 200 });

            // Scroll partway down so a mid-list item is the first visible one.
            await h.userScroll(250);
            await h.waitFor(() => expect(h.scrollTop()).toBe(250));
            const scrollTopBefore = h.scrollTop();
            const m2TopBefore = h.viewport().querySelector('[data-message-id="m2"]')!.getBoundingClientRect().top;

            await h.prependItem('m0', { height: 150 });

            // The viewport scrolled down by exactly the prepended item's
            // height, so the previously-visible item's screen position (its
            // rect relative to the viewport) is unchanged.
            await h.waitFor(() => expect(h.scrollTop()).toBe(scrollTopBefore + 150));
            const m2TopAfter = h.viewport().querySelector('[data-message-id="m2"]')!.getBoundingClientRect().top;
            expect(m2TopAfter).toBe(m2TopBefore);
        });
    });

    describe('imperative scrollTo', () => {
        it('scrollToEnd() reaches the bottom edge', async () => {
            const h = mountScroller({ autoScroll: false, clientHeight: 300 });
            // Each appendItem is awaited to completion before the next
            // starts, so by here all 3 items' DOM nodes + geometry mocks are
            // already installed — no extra wait needed before calling the
            // imperative API directly.
            await h.appendItem('m1', { height: 200 });
            await h.appendItem('m2', { height: 200 });
            await h.appendItem('m3', { height: 200 });
            h.setScrollTop(0);

            h.scrollToEnd();

            await h.waitFor(() => expect(h.scrollTop()).toBe(h.rig.maxScrollTop()));
        });

        it('scrollToMessage(id) aligns the target to the viewport edge', async () => {
            const h = mountScroller({ autoScroll: false, clientHeight: 300 });
            await h.appendItem('m1', { height: 200 });
            await h.appendItem('m2', { height: 200 });
            await h.appendItem('m3', { height: 200 });

            h.scrollToMessage('m2', { align: 'start' });

            // m2 starts at virtual top 200 — align:"start" puts it flush
            // with the viewport top, so scrollTop === its virtual top.
            await h.waitFor(() => expect(h.scrollTop()).toBe(h.rig.itemTop('m2')));
        });
    });
});
