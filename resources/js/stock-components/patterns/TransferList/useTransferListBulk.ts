import { ref } from 'vue';
import type { Ref } from 'vue';

interface TransferListBulkOptions {
    /** The chosen ids: the TransferList's v-model, as the host holds it. */
    value: Ref<number[]>;
    /** True while the ids are resolved, so the list (and the host) wait. */
    busy: Ref<boolean>;
    /** What the page shows when the ids could not be resolved and the error says nothing better. */
    fallbackError: string;
}

export function useTransferListBulk({ value, busy, fallbackError }: TransferListBulkOptions) {
    const bulkError = ref<string | null>(null);

    async function resolveBulk(
        resolveIds: () => Promise<number[]>,
        apply: (before: number[], ids: Set<number>) => number[],
    ): Promise<{ added: number; removed: number } | null> {
        busy.value = true;
        bulkError.value = null;
        try {
            const ids = new Set(await resolveIds());
            const before = new Set(value.value);
            const next = apply(value.value, ids);
            value.value = next;
            const added = next.filter(id => !before.has(id)).length;

            return { added, removed: before.size - (next.length - added) };
        } catch (error) {
            bulkError.value = error instanceof Error ? error.message : fallbackError;

            return null;
        } finally {
            busy.value = false;
        }
    }

    /** Adds every id the host resolves for the directory's search and filters. */
    async function addMatching(resolveIds: () => Promise<number[]>): Promise<void> {
        await resolveBulk(resolveIds, (before, ids) => [...before, ...[...ids].filter(id => !before.includes(id))]);
    }

    /** Removes every chosen id the host resolves for the selected panel's search and filters. */
    async function removeMatching(resolveIds: () => Promise<number[]>): Promise<void> {
        await resolveBulk(resolveIds, (before, ids) => before.filter(id => !ids.has(id)));
    }

    return { bulkError, addMatching, removeMatching };
}
