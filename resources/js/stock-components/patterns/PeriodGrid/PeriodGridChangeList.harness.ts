import { fireEvent, render, within } from '@testing-library/vue';
import { h } from 'vue';
import type { Component } from 'vue';
import PeriodGridChangeList from './PeriodGridChangeList.vue';
import type { PeriodGridChange } from './periodGridEditing';
import type { PeriodGridRow } from './periodGridLayout';
import type { PeriodGridValueFormatter } from './periodGridText';

/**
 * Test harness for PeriodGridChangeList (page-object analogue). Groups are
 * regions named by their row; each change is a list item, read as its text with
 * the pieces spaced; removing presses the item's "Remove this change" button.
 */

type GridValue = number | string;

interface PeriodGridChangeListHarnessProps {
    rows: PeriodGridRow<GridValue>[];
    changes: PeriodGridChange<GridValue>[];
    formatValue?: PeriodGridValueFormatter<GridValue>;
    problems?: (change: PeriodGridChange<GridValue>, index: number) => string[];
}

interface PeriodGridChangeListHarness {
    /** The group headings, top to bottom. */
    groups(): string[];
    /** A group's changes, each as "range before → becomes after". */
    items(group: string): string[];
    /** Press "Remove this change" on a group's `n`th change. */
    remove(group: string, n: number): Promise<void>;
    /** The indexes `remove` emitted, in order. */
    removed(): number[];
    /** The alerts under a group's `n`th change. */
    problems(group: string, n: number): string[];
}

export function renderPeriodGridChangeList(props: PeriodGridChangeListHarnessProps): PeriodGridChangeListHarness {
    const removed: number[] = [];
    const utils = render({
        setup: () => () => h(PeriodGridChangeList as Component, { ...props, onRemove: (index: number) => removed.push(index) }),
    });
    const scope = () => within(utils.container as HTMLElement);
    const group = (name: string) => within(scope().getByRole('region', { name }));
    const item = (name: string, n: number) => group(name).getAllByRole('listitem')[n]!;
    const spaced = (el: Element) =>
        Array.from(el.querySelectorAll('span'))
            .filter(span => span.children.length === 0 && !span.closest('[role="alert"]'))
            .map(span => span.textContent?.trim() ?? '')
            .filter(Boolean)
            .join(' ');

    return {
        groups: () =>
            scope()
                .getAllByRole('heading')
                .map(heading => heading.textContent?.trim() ?? ''),
        items: name => group(name).getAllByRole('listitem').map(spaced),
        remove: async (name, n) => {
            await fireEvent.click(within(item(name, n)).getByRole('button', { name: 'Remove this change' }));
        },
        removed: () => removed,
        problems: (name, n) => Array.from(within(item(name, n)).queryByRole('alert')?.children ?? []).map(line => line.textContent?.trim() ?? ''),
    };
}
