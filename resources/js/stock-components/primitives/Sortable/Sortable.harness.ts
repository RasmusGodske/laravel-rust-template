import { render } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h, ref } from 'vue';
import type { Ref } from 'vue';
import { Sortable } from './index';

export interface Metric {
    key: string;
    name: string;
}

export const METRICS: Metric[] = [
    { key: 'total_expense', name: 'Total expense' },
    { key: 'total_value', name: 'Total value' },
    { key: 'percentage', name: 'Percentage' },
];

interface SortableHarness extends RenderResult {
    /** The list, as the page holds it. */
    order: Ref<Metric[]>;
    /** The rows as drawn, in order. */
    rowNames(): string[];
    /** The row of an item. */
    row(name: string): HTMLElement;
    /** The grab handle of an item's row. */
    handle(name: string): HTMLElement;
    /** The list element. */
    list(): HTMLElement;
    /**
     * A person's drop: the row at `from` is dropped at `to`, through vuedraggable's own drag handlers, which is what
     * SortableJS calls when a drag ends. The result is the order the page then holds.
     */
    drop(from: number, to: number): Promise<string[]>;
    /** The options the list hands vuedraggable (SortableJS): the shared drag look, then the page's own. */
    options(): Record<string, unknown>;
}

/** A list of metrics in a table body, each row with a handle, like the metrics table. */
export function renderSortable(props: Record<string, unknown> = {}): SortableHarness {
    const order = ref<Metric[]>(METRICS.map(metric => ({ ...metric })));
    const listRef = ref<{ $el: HTMLElement; $: { subTree: { component?: { proxy: Record<string, (event: unknown) => void> } } } } | null>(null);

    const Page = defineComponent({
        setup: () => () =>
            h('table', {}, [
                h(
                    Sortable,
                    {
                        ref: listRef,
                        modelValue: order.value,
                        'onUpdate:modelValue': (next: Metric[]) => (order.value = next),
                        tag: 'tbody',
                        itemKey: 'key',
                        handle: '.drag-handle',
                        ghostClass: 'opacity-50',
                        chosenClass: 'bg-brand-subtle',
                        itemLabel: (metric: Metric) => metric.name,
                        ...props,
                    },
                    {
                        item: ({ element }: { element: Metric }) =>
                            h('tr', { 'data-testid': `row-${element.key}` }, [
                                h('td', [h('span', { class: 'drag-handle', 'data-testid': `handle-${element.key}` }, 'drag')]),
                                h('td', element.name),
                            ]),
                    },
                ),
            ]),
    });

    const utils = render(Page);
    const container = utils.container as HTMLElement;
    const names = (): string[] => Array.from(container.querySelectorAll('tbody > tr')).map(row => row.querySelectorAll('td')[1]?.textContent ?? '');
    const keyOf = (name: string): string => (order.value.find(metric => metric.name === name) as Metric).key;

    return {
        ...utils,
        order,
        rowNames: names,
        row: name => container.querySelector(`[data-testid="row-${keyOf(name)}"]`) as HTMLElement,
        handle: name => container.querySelector(`[data-testid="handle-${keyOf(name)}"]`) as HTMLElement,
        list: () => container.querySelector('tbody') as HTMLElement,
        options() {
            const draggable = (listRef.value as unknown as { $: { subTree: { component: { vnode: { props: Record<string, unknown> } } } } }).$.subTree
                .component;

            return draggable.vnode.props;
        },
        async drop(from, to) {
            // The draggable component inside the Sortable: its drag handlers are the ones SortableJS calls.
            const draggable = (listRef.value as unknown as { $: { subTree: { component: { proxy: Record<string, (event: unknown) => void> } } } }).$
                .subTree.component.proxy;
            const item = container.querySelectorAll('tbody > tr')[from] as HTMLElement;
            draggable.onDragStart({ item });
            draggable.onDragUpdate({ item, from: container.querySelector('tbody'), oldIndex: from, newIndex: to });
            await Promise.resolve();

            return order.value.map(metric => metric.name);
        },
    };
}
