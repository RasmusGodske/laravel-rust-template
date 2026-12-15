import { fireEvent, render, within } from '@testing-library/vue';
import { defineComponent, h, ref } from 'vue';
import type { Component } from 'vue';
import { HorizontalNavigation, HorizontalNavigationOption } from './index';

interface OptionSpec {
    value: string;
    label: string;
    badge?: number | null;
    href?: string;
}

/**
 * Mounts HorizontalNavigation with a reactive v-model wrapper (the v-model
 * recipe) so tests assert the resulting active state, not emitted events.
 */
export function renderHorizontalNavigation(options: OptionSpec[], initialActive: string) {
    const active = ref(initialActive);

    const utils = render(
        defineComponent({
            setup: () => () =>
                h(
                    HorizontalNavigation as Component,
                    {
                        modelValue: active.value,
                        'onUpdate:modelValue': (value: string) => {
                            active.value = value;
                        },
                        ariaLabel: 'Sections',
                    },
                    () =>
                        options.map(option =>
                            h(
                                HorizontalNavigationOption as Component,
                                { key: option.value, value: option.value, badge: option.badge ?? null, href: option.href },
                                () => option.label,
                            ),
                        ),
                ),
        }),
    );

    const scope = () => within(utils.container as HTMLElement);
    const option = (label: string): HTMLElement => scope().getByText(label).closest('button, a') as HTMLElement;

    return {
        ...utils,
        activeValue: () => active.value,
        option,
        isActive: (label: string) => option(label).getAttribute('aria-current') === 'true',
        clickOption: async (label: string) => {
            await fireEvent.click(option(label));
        },
    };
}
