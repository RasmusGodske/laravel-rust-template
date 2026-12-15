import { fireEvent, render, screen, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h, nextTick, type VNodeChild } from 'vue';
import { vi } from 'vitest';
import { EntityFrame } from './index';
import type { EntityFrameProps } from './index';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

/**
 * Test harness for the EntityFrame pattern (page-object analogue). Rendered
 * standalone, so tab and meta links fall back to plain anchors (see
 * design-system/lib/link.ts). Queries are scoped to the render's own container,
 * except the More menu, which reka teleports to document.body.
 *
 * Layout geometry is zero under happy-dom, so the overflow tests declare a
 * `layout`: the harness answers getBoundingClientRect for the bar and for the
 * hidden measuring row, and replaces ResizeObserver with one the test can fire.
 */

interface FrameLayout {
    /** Width of the tab bar. */
    available: number;
    /** Natural width of every tab. */
    tabWidth: number;
    /** Width of the trigger reading "More". */
    moreWidth: number;
    /** Width of the trigger showing the active tab's label. */
    activeMoreWidth: number;
    /** Height of the sticky tab bar. */
    barHeight?: number;
}

interface EntityFrameSlots {
    avatar?: () => VNodeChild;
    tags?: () => VNodeChild;
    actions?: () => VNodeChild;
    notice?: () => VNodeChild;
    tab?: (props: { tab: { value: string; label: string } }) => VNodeChild;
    default?: () => VNodeChild;
}

interface EntityFrameHarness extends RenderResult {
    /** The page h1. */
    heading(): HTMLElement;
    /** The element showing this exact text inside the frame, or null. */
    text(text: string): HTMLElement | null;
    /** How many `·` separators the meta line shows. */
    separatorCount(): number;
    /** A link by its accessible name, or null. */
    link(name: string | RegExp): HTMLElement | null;
    /** A button by its accessible name, or null. */
    button(name: string | RegExp): HTMLElement | null;
    /** The frame's root element. */
    frame(): HTMLElement;
    /** The tab bar landmark, or null when the frame renders no bar. */
    tabBar(): HTMLElement | null;
    /** A tab (link) in the bar by its label, or null when it is not shown there. */
    tab(label: string): HTMLElement | null;
    /** The labels of the tabs shown in the bar, in order. */
    shownTabLabels(): string[];
    /** The More trigger inside the bar, or null when nothing overflows. */
    moreTrigger(): HTMLElement | null;
    /** Opens the More menu and returns the labels of its items. */
    openMoreMenu(): Promise<string[]>;
    /** Selects an item of the open More menu by its label. */
    selectMoreItem(label: string): Promise<void>;
    /** Waits for the measure-then-render pass that follows mounting. */
    settled(): Promise<void>;
    /** Simulates the bar changing width. */
    resizeTo(available: number): Promise<void>;
    /** Whether `a` comes before `b` in document order. */
    precedes(a: HTMLElement, b: HTMLElement): boolean;
}

interface EntityFrameOptions {
    props?: Partial<EntityFrameProps>;
    slots?: EntityFrameSlots;
    layout?: FrameLayout;
}

class FakeResizeObserver {
    static instances: FakeResizeObserver[] = [];
    constructor(private readonly callback: ResizeObserverCallback) {
        FakeResizeObserver.instances.push(this);
    }
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
    fire(): void {
        this.callback([], this as unknown as ResizeObserver);
    }
}

function installLayout(layout: FrameLayout | undefined, state: { available: number }): void {
    FakeResizeObserver.instances = [];
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
    if (!layout) {
        return;
    }
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
        const measure = this.getAttribute('data-measure');
        let width = 0;
        if (this.classList.contains('sticky')) {
            return { width: 0, height: layout.barHeight ?? 0, top: 0, left: 0, right: 0, bottom: 0, x: 0, y: 0, toJSON: () => ({}) };
        }
        if (this.tagName === 'NAV') {
            width = state.available;
        } else if (measure === 'more') {
            width = layout.moreWidth;
        } else if (measure === 'active-more') {
            width = layout.activeMoreWidth;
        } else if (measure?.startsWith('tab:')) {
            width = layout.tabWidth;
        }
        return { width, height: 0, top: 0, left: 0, right: width, bottom: 0, x: 0, y: 0, toJSON: () => ({}) };
    });
}

export function renderEntityFrame(options: EntityFrameOptions = {}): EntityFrameHarness {
    const state = { available: options.layout?.available ?? 0 };
    installLayout(options.layout, state);

    const props = {
        componentEnvironment: createComponentEnvironment(),
        title: 'Ada Lovelace',
        activeTab: 'overview',
        tabsLabel: 'User sections',
        ...options.props,
    };
    const utils = render(EntityFrame, { props, slots: options.slots });

    const root = () => utils.container as HTMLElement;
    const scope = () => within(root());
    const bar = () => scope().queryByRole('navigation', { name: props.tabsLabel }) as HTMLElement | null;
    const moreTrigger = () => (bar() ? within(bar() as HTMLElement).queryByRole('button') : null);

    return {
        ...utils,
        heading: () => scope().getByRole('heading', { level: 1 }),
        text: text => scope().queryByText(text),
        separatorCount: () => scope().queryAllByText('·').length,
        link: name => scope().queryByRole('link', { name }),
        button: name => scope().queryByRole('button', { name }),
        // The frame root is the element that carries the exposed CSS variables; found from the h1 up.
        frame: () => scope().getByRole('heading', { level: 1 }).closest('[style*="--entity-frame"]') as HTMLElement,
        tabBar: bar,
        tab: label => (bar() ? within(bar() as HTMLElement).queryByRole('link', { name: label }) : null),
        shownTabLabels: () =>
            bar()
                ? within(bar() as HTMLElement)
                      .queryAllByRole('link')
                      .map(link => link.textContent?.trim() ?? '')
                : [],
        moreTrigger,
        openMoreMenu: async () => {
            await fireEvent.click(moreTrigger() as HTMLElement);
            const menu = await screen.findByRole('menu');
            return within(menu)
                .getAllByRole('menuitem')
                .map(item =>
                    Array.from(item.querySelectorAll('a, span > span'))
                        .map(part => part.textContent?.trim())
                        .join(' '),
                );
        },
        selectMoreItem: async label => {
            const menu = await screen.findByRole('menu');
            await fireEvent.click(within(menu).getByRole('menuitem', { name: new RegExp(label) }));
        },
        settled: () => nextTick(),
        resizeTo: async available => {
            state.available = available;
            FakeResizeObserver.instances.forEach(observer => observer.fire());
            await Promise.resolve();
            await Promise.resolve();
        },
        precedes: (a, b) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING),
    };
}

/** A plain element for slot content. */
export function slotText(tag: string, text: string): () => VNodeChild {
    return () => h(tag, text);
}
