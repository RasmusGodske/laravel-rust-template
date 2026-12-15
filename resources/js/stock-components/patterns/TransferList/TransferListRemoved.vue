<script setup lang="ts">
/**
 * The Removed list under a TransferList's panels (internal; not exported): the rows taken out since
 * the baseline, struck through, each with an undo, plus "Undo all". It names only rows it is given;
 * the rest are counted in "+N more".
 */
import { Button } from '@/stock-components/primitives/Button';

import { useInjectedTranslate } from '@/stock-components/lib/translations.generated';

defineProps<{
    /** How many rows were removed since the baseline. */
    count: number;
    /** The removed rows that have a name to show, already limited. */
    listed: { id: number; name: string }[];
    overflow: number;
}>();

const emit = defineEmits<{
    undo: [id: number];
    undoAll: [];
}>();

const t = useInjectedTranslate();
</script>

<template>
    <div class="flex flex-col gap-2 rounded-lg border border-border bg-muted px-4 py-3" data-testid="transfer-list--removed">
        <div class="flex items-center justify-between gap-3">
            <h3 class="text-sm font-semibold text-foreground" data-testid="transfer-list--removed-heading">{{ t('stock-transfer-list-removed-heading', { count }) }}</h3>
            <Button variant="ghost" size="sm" @click="() => emit('undoAll')">{{ t('stock-transfer-list-removed-undo-all') }}</Button>
        </div>
        <ul class="flex flex-wrap items-center gap-x-4 gap-y-1">
            <li v-for="item in listed" :key="item.id" class="flex items-center gap-1 text-sm">
                <span class="text-muted-foreground line-through" data-testid="transfer-list--removed-name">{{ item.name }}</span>
                <Button variant="ghost" size="sm" :aria-label="t('stock-transfer-list-removed-undo-one', { name: item.name })" @click="() => emit('undo', item.id)">{{ t('stock-transfer-list-removed-undo') }}</Button>
            </li>
            <li v-if="overflow > 0" class="text-sm text-muted-foreground" data-testid="transfer-list--removed-overflow">{{ t('stock-transfer-list-removed-more', { count: overflow }) }}</li>
        </ul>
    </div>
</template>
