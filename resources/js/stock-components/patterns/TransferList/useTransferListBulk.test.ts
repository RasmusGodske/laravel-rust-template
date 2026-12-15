import { describe, expect, it } from 'vitest';
import { computed, defineComponent, h, ref } from 'vue';
import { render } from '@testing-library/vue';
import { useTransferListBulk } from './useTransferListBulk';

type Bulk = ReturnType<typeof useTransferListBulk>;

/** A host that holds the ids as a parent's v-model, as a connected TransferList does: the value is read back only in the next render. */
function mountUnderParentModel(initial: number[]): { bulk: () => Bulk; ids: () => number[] } {
    const ids = ref<number[]>(initial);
    let bulk: Bulk | undefined;
    const Child = defineComponent({
        props: { modelValue: { type: Array, required: true } },
        emits: ['update:modelValue'],
        setup(props, { emit }) {
            // What `defineModel` gives a component whose parent binds v-model: reads the prop, writes by emitting.
            const value = computed<number[]>({ get: () => props.modelValue as number[], set: next => emit('update:modelValue', next) });
            bulk = useTransferListBulk({ value, busy: ref(false), fallbackError: 'Could not resolve.' });

            return () => null;
        },
    });
    render(
        defineComponent({ setup: () => () => h(Child, { modelValue: ids.value, 'onUpdate:modelValue': (next: number[]) => (ids.value = next) }) }),
    );

    return { bulk: () => bulk!, ids: () => ids.value };
}

describe('useTransferListBulk', () => {
    it('adds the ids the host resolves, skipping those already chosen, under a parent v-model', async () => {
        const host = mountUnderParentModel([1, 2]);

        await host.bulk().addMatching(() => Promise.resolve([2, 3, 4]));
        expect(host.ids()).toEqual([1, 2, 3, 4]);
    });

    it('removes the ids the host resolves, under a parent v-model', async () => {
        const host = mountUnderParentModel([1, 2, 3]);

        await host.bulk().removeMatching(() => Promise.resolve([1, 3, 9]));
        expect(host.ids()).toEqual([2]);
    });

    it('leaves the ids alone and keeps the error when they cannot be resolved', async () => {
        const host = mountUnderParentModel([1]);

        await host.bulk().addMatching(() => Promise.reject(new Error('The server is busy.')));
        expect(host.ids()).toEqual([1]);
        expect(host.bulk().bulkError.value).toBe('The server is busy.');
    });
});
