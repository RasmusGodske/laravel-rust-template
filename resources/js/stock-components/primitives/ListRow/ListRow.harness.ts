import { fireEvent, render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h } from 'vue';
import { ListRow } from './index';

interface ListRowProps {
    title?: string;
    subtitle?: string;
    href?: string;
    clickable?: boolean;
    /** Fill the #actions slot with a checkbox. */
    withAction?: boolean;
}

interface ListRowHarness extends RenderResult {
    /** The row's list item. */
    item(): HTMLElement;
    /** The element that carries the title text. */
    title(): HTMLElement;
    /** The link the row renders, or null. */
    link(): HTMLElement | null;
    /** The button the row renders, or null. */
    button(): HTMLElement | null;
    /** The checkbox placed in #actions, or null. */
    actionCheckbox(): HTMLElement | null;
    /** Activates the row's button. */
    activate(): Promise<void>;
    /** Emitted `click` events, from the ListRow itself. */
    clicks(): number;
    hasText(text: string): boolean;
}

export function renderListRow({ withAction = false, ...props }: ListRowProps = {}): ListRowHarness {
    let clicks = 0;
    const utils = render(
        defineComponent({
            setup: () => () =>
                h('ul', [
                    h(
                        ListRow,
                        { title: 'Monthly summary', ...props, onClick: () => clicks++ },
                        {
                            leading: () => h('span', 'AL'),
                            trailing: () => h('span', '1.200,00 DKK'),
                            ...(withAction ? { actions: () => h('input', { type: 'checkbox', 'aria-label': 'Select' }) } : {}),
                        },
                    ),
                ]),
        }),
    );
    const view = within(utils.container as HTMLElement);

    return {
        ...utils,
        item: () => view.getByRole('listitem'),
        title: () => view.getByText('Monthly summary'),
        link: () => view.queryByRole('link'),
        button: () => view.queryByRole('button'),
        actionCheckbox: () => view.queryByRole('checkbox'),
        activate: async () => {
            const button = view.getByRole('button');
            await fireEvent.click(button);
        },
        clicks: () => clicks,
        hasText: (text: string) => (utils.container.textContent ?? '').includes(text),
    };
}
