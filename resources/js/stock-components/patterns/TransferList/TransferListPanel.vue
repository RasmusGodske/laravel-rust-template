<script setup lang="ts" generic="TRow extends { id: number }, TFilters extends object = Record<string, any>">
import { computed, useSlots, type Component } from 'vue';
import { Plus, X } from 'lucide-vue-next';
import { Badge } from '@/stock-components/primitives/Badge';
import { Button } from '@/stock-components/primitives/Button';
import { Callout } from '@/stock-components/primitives/Callout';
import { DataTable, type DataTableColumn } from '@/stock-components/patterns/DataTable';
import { EmptyState } from '@/stock-components/patterns/EmptyState';
import { FilterBar } from '@/stock-components/patterns/FilterBar';
import { Pagination } from '@/stock-components/patterns/Pagination';
import { TablePanel, TablePanelSelectionBar } from '@/stock-components/patterns/TablePanel';
import { MOVE_KEY, type TransferListNoun, type TransferListSide } from './transferListLogic';

import { useInjectedTranslate } from '@/stock-components/lib/generated';

interface TransferListPanelModel<TRow> {
    side: TransferListSide;
    label: string;
    rows: TRow[];
    total: number;
    countText: string;
    bulkLabel: string;
    bulkDisabled: boolean;
    empty: { title: string; description?: string } | null;
    refinements: number;
    firstLoad: boolean;
    dimmed: boolean;
    loading: boolean;
    error: string | null;
    errorOnly: boolean;
    showFilterBar: boolean;
    columns: DataTableColumn<TRow>[];
    range: string | null;
}

const props = defineProps<{
    panel: TransferListPanelModel<TRow>;
    search: string;
    filters: Partial<TFilters>;
    page: number;
    /** Ticked row ids. */
    ticked: number[];
    pageSize: number;
    busy: boolean;
    noun: TransferListNoun;
    nameKey: string;
    isSelectable?: (row: TRow) => boolean;
    isNew: (row: TRow) => boolean;
    icon: Component;
    searchPlaceholder: string;
}>();
const t = useInjectedTranslate();


const emit = defineEmits<{
    bulk: [];
    search: [query: string];
    filters: [patch: Partial<TFilters>];
    clearAll: [];
    page: [page: number];
    retry: [];
    moveTicked: [];
    add: [row: TRow];
    remove: [row: TRow];
    'update:ticked': [ids: number[]];
}>();

defineSlots<{
    [k: `cell-${string}`]: (p: { row: TRow; value: unknown }) => unknown;
    filters?: (p: { side: TransferListSide; filters: Partial<TFilters>; update: (patch: Partial<TFilters>) => unknown }) => unknown;
}>();

const slots = useSlots();
/** Every cell slot the page supplied, plus the name cell, which is always rendered. */
const cellSlots = computed(() => {
    const keys = new Set(
        Object.keys(slots)
            .filter(name => name.startsWith('cell-'))
            .map(name => name.slice('cell-'.length)),
    );
    keys.add(props.nameKey);
    return [...keys].map(key => ({ key, name: `cell-${key}` as const }));
});

const side = computed(() => props.panel.side);
const skeletonRows = computed(() => Math.min(props.pageSize, 4));

function nameOf(row: TRow): string {
    return String((row as Record<string, unknown>)[props.nameKey] ?? '');
}
</script>

<template>
    <TablePanel ux-decision="collection-display.can-grow" class="min-w-0" :data-testid="`transfer-list--${side}`">
        <template #toolbar>
            <div class="flex w-full flex-col gap-3">
                <div class="flex items-center justify-between gap-3">
                    <div class="flex min-w-0 items-baseline gap-2">
                        <h3 class="truncate text-sm font-semibold text-foreground">{{ panel.label }}</h3>
                        <span class="shrink-0 text-sm text-muted-foreground" :data-testid="`transfer-list--${side}--count`">{{
                            panel.countText
                        }}</span>
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        class="shrink-0"
                        :disabled="panel.bulkDisabled"
                        :loading="busy"
                        :data-testid="`transfer-list--${side}--bulk`"
                        @click="() => emit('bulk')"
                    >
                        {{ panel.bulkLabel }}
                    </Button>
                </div>
                <FilterBar
                    v-if="panel.showFilterBar"
                    class="w-full"
                    :testid="`transfer-list--${side}--filters`"
                    searchable
                    :searchPlaceholder="searchPlaceholder"
                    :activeCount="panel.refinements"
                    :search="search"
                    @search="(query: string) => emit('search', query)"
                    @clearAll="() => emit('clearAll')"
                >
                    <slot name="filters" :side="side" :filters="filters" :update="(patch: Partial<TFilters>) => emit('filters', patch)" />
                </FilterBar>
            </div>
        </template>

        <template v-if="ticked.length > 0" #selection>
            <div :data-testid="`transfer-list--${side}--selection`">
                <TablePanelSelectionBar :count="ticked.length" @clear="() => emit('update:ticked', [])">
                    <Button size="sm" :data-testid="`transfer-list--${side}--selection-action`" @click="() => emit('moveTicked')">
                        {{ side === 'directory' ? t('stock-transfer-list-panel-add-count', { count: ticked.length }) : t('stock-transfer-list-panel-remove-count', { count: ticked.length }) }}
                    </Button>
                </TablePanelSelectionBar>
            </div>
        </template>

        <div v-if="panel.errorOnly" :data-testid="`transfer-list--${side}--empty`">
            <EmptyState ux-decision="empty-display.nothing-to-make" :icon="icon" :title="t('stock-transfer-list-panel-couldnt-load', { things: noun.many })" :description="panel.error ?? undefined">
                <Button variant="outline" @click="() => emit('retry')">{{ t('stock-transfer-list-panel-try-again') }}</Button>
            </EmptyState>
        </div>

        <template v-else>
            <Callout v-if="panel.error" intent="destructive" :title="t('stock-transfer-list-panel-couldnt-load-stop', { things: noun.many })" live="polite" class="m-3">
                {{ panel.error }}
                <template #action>
                    <Button variant="outline" size="sm" @click="() => emit('retry')">{{ t('stock-transfer-list-panel-try-again') }}</Button>
                </template>
            </Callout>
            <div
                :class="['transition-opacity duration-150', panel.dimmed ? 'opacity-55' : 'opacity-100']"
                :aria-busy="panel.loading"
                :data-dimmed="panel.dimmed"
                :data-testid="`transfer-list--${side}--body`"
            >
                <DataTable
                    :rows="panel.rows"
                    :columns="panel.columns"
                    rowKey="id"
                    layout="fixed"
                    density="compact"
                    selectable
                    :rowSelectable="side === 'directory' ? isSelectable : undefined"
                    :selectedKeys="ticked"
                    :loading="panel.firstLoad"
                    :skeletonRows="skeletonRows"
                    @update:selectedKeys="emit('update:ticked', $event.map(Number))"
                >
                    <template v-for="cell in cellSlots" :key="cell.name" #[cell.name]="slotProps">
                        <div v-if="side === 'selected' && cell.key === nameKey && isNew(slotProps.row)" class="flex min-w-0 items-center gap-2">
                            <div class="min-w-0 flex-1">
                                <slot :name="cell.name" v-bind="slotProps">{{ slotProps.value }}</slot>
                            </div>
                            <Badge intent="info" data-testid="transfer-list--new">{{ t('stock-transfer-list-panel-new') }}</Badge>
                        </div>
                        <slot v-else :name="cell.name" v-bind="slotProps">{{ slotProps.value }}</slot>
                    </template>
                    <template #[`cell-${MOVE_KEY}`]="{ row }">
                        <Button
                            v-if="side === 'directory'"
                            variant="ghost"
                            size="icon-sm"
                            :disabled="isSelectable ? !isSelectable(row) : false"
                            :aria-label="t('stock-transfer-list-panel-add-one', { name: nameOf(row) })"
                            @click="() => emit('add', row)"
                        >
                            <Plus class="size-4" aria-hidden="true" />
                        </Button>
                        <Button v-else variant="ghost" size="icon-sm" :aria-label="t('stock-transfer-list-panel-remove-one', { name: nameOf(row) })" @click="() => emit('remove', row)">
                            <X class="size-4" aria-hidden="true" />
                        </Button>
                    </template>
                    <template #empty>
                        <div v-if="panel.empty" :data-testid="`transfer-list--${side}--empty`">
                            <EmptyState ux-decision="empty-display.nothing-to-make" :icon="icon" :title="panel.empty.title" :description="panel.empty.description" />
                        </div>
                        <div v-else class="h-24" aria-hidden="true" />
                    </template>
                </DataTable>
            </div>
        </template>

        <template v-if="panel.range && !panel.errorOnly" #footer>
            <div class="flex flex-wrap items-center justify-between gap-3">
                <p class="text-sm text-muted-foreground" :data-testid="`transfer-list--${side}--range`">{{ panel.range }}</p>
                <Pagination
                    compact
                    :page="page"
                    :total="panel.total"
                    :perPage="pageSize"
                    :ariaLabel="`${panel.label} pages`"
                    @page="(next: number) => emit('page', next)"
                />
            </div>
        </template>
    </TablePanel>
</template>
