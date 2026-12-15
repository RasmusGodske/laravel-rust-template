/**
 * Test harness for the QueryBuilder pattern: mounts it inside a host that owns the v-model
 * and exposes what a person sees and does. Tests talk to THIS, never to the DOM directly.
 */
import { fireEvent, render, within } from '@testing-library/vue';
import { defineComponent, h, nextTick, ref } from 'vue';
import QueryBuilder from './QueryBuilder.vue';
import type { QueryBuilderCriteriaSlotProps, QueryBuilderField, QueryBuilderGroup } from './queryBuilderTypes';
import { storyFields } from './QueryBuilder.fixtures';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';

interface MountOptions {
    fields?: QueryBuilderField[];
    value?: QueryBuilderGroup[];
    currencies?: string[];
    /** Draws the criteria for kinds the pattern has no input for. */
    withCriteriaSlot?: boolean;
    agent?: 'on' | 'off';
}

export async function renderQueryBuilder(options: MountOptions = {}) {
    const model = ref<QueryBuilderGroup[]>(options.value ?? []);

    const Host = defineComponent({
        setup() {
            return () =>
                h(
                    QueryBuilder,
                    {
                        componentEnvironment: createComponentEnvironment(),
                        agent: options.agent ?? 'on',
                        fields: options.fields ?? storyFields,
                        currencies: options.currencies ?? ['EUR', 'DKK'],
                        modelValue: model.value,
                        'onUpdate:modelValue': (next: QueryBuilderGroup[]) => (model.value = next),
                    },
                    options.withCriteriaSlot
                        ? {
                              criteria: (slot: QueryBuilderCriteriaSlotProps) =>
                                  h('button', { type: 'button', onClick: () => slot.update(`picked-for-${slot.kind}`) }, `Draw ${slot.kind}`),
                          }
                        : {},
                );
        },
    });

    /** Let the rule's watchers and the builder's own deep watcher run, then the host take the emitted copy. */
    const settle = async () => {
        await nextTick();
        await new Promise(resolve => setTimeout(resolve, 0));
        await nextTick();
    };

    const utils = render(Host);
    const screen = within(utils.container as HTMLElement);
    await nextTick();

    return {
        ...utils,
        value: () => model.value,
        /** The page replaces the filter (a reset, another saved filter). */
        async replaceValue(next: QueryBuilderGroup[]) {
            model.value = next;
            await settle();
        },
        groupCount: () => model.value.length,
        ruleCount: () => model.value.reduce((count, group) => count + group.sentences.length, 0),
        async addFilter() {
            await fireEvent.click(screen.getByRole('button', { name: '+ Add filter' }));
            await settle();
        },
        async addRule() {
            await fireEvent.click(screen.getAllByRole('button', { name: '+ Add' })[0]);
            await settle();
        },
        async addGroup() {
            await fireEvent.click(screen.getAllByRole('button', { name: '+ Add' }).at(-1) as HTMLElement);
            await settle();
        },
        async deleteRule(index: number) {
            await fireEvent.click(screen.getAllByRole('button', { name: 'Delete' })[index]);
            await settle();
        },
        async type(placeholder: string, text: string) {
            await fireEvent.update(screen.getByPlaceholderText(placeholder), text);
            await settle();
        },
        async drawCriteria() {
            await fireEvent.click(screen.getByRole('button', { name: /^Draw / }));
            await settle();
        },
        hasText: (text: string) => screen.queryByText(text) !== null,
        hasPlaceholder: (placeholder: string) => screen.queryByPlaceholderText(placeholder) !== null,
        operatorPickers: () => screen.queryAllByRole('radiogroup').length,
        async chooseOperator(label: string, index = 0) {
            await fireEvent.click(screen.getAllByRole('radio', { name: label })[index]);
            await settle();
        },
    };
}
