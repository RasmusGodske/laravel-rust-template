<!--
Purpose: Cars
Who: a person who looks after the fleet, looking for a car.
Job: find a car and open it.
Reasons, in order:
  1. Find a car (search, sort) and see how many there are.
  2. Add a car (the action at the top right, or in the empty state).
  3. Open a car to read or change it.
Not here: the form for a car (its own page).
UX decisions: form-placement.small, action-feedback.worked, action-feedback.failed, collection-display.can-grow, row-actions-display.one, empty-display.nothing-yet, empty-display.nothing-to-make, empty-display.nothing-matches, page-actions-placement.main, new-thing-wording.made-now, unavailable-display.never-allowed, column-sorting.quick-and-useful, column-sorting.slow-or-unused
-->
<script setup lang="ts">
// The model list page: what every list page of a service is made of. The frame says what the page is and holds its action; the body is one table panel
// (search, the table, the count at the foot) or, with nothing listed yet, an empty state with the same action. Making a car (3 fields) is a dialog opened by the
// button (UX decision `form-placement.small`), never a form left open on the list, and no button takes the person back: the trail above is the way back.
import { Car, ChevronRight, Inbox, Plus, SearchX } from 'lucide-vue-next';
import { computed, ref } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { ListRow } from '@/stock-components/primitives/ListRow';
import { DataTable, type DataTableColumn } from '@/stock-components/patterns/DataTable';
import { EmptyState } from '@/stock-components/patterns/EmptyState';
import { FilterBar } from '@/stock-components/patterns/FilterBar';
import { IndexFrame } from '@/stock-components/patterns/IndexFrame';
import { TablePanel, TablePanelFooter } from '@/stock-components/patterns/TablePanel';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { CarFormDialog } from '../../components/CarFormDialog';
import type { CarFormValues, CarIndex } from '../../generated/pages';

import { useTranslate } from '@/domain-components/modules/car/generated/translations';

type CarListRow = CarIndex['cars'][number];

const props = withDefaults(
    defineProps<
        CarIndex & {
            /** What the server refused when a car was made, by field. */
            errors?: Partial<Record<keyof CarFormValues, string>>;
            processing?: boolean;
            componentEnvironment: ComponentEnvironment;
        }
    >(),
    { errors: () => ({}), processing: false },
);
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{
    submit: [values: CarFormValues];
    open: [id: string];
}>();

/** The dialog that makes a car is open (the connected page closes it when the car is saved). */
const creating = defineModel<boolean>('creating', { default: false });
const emptyCar: CarFormValues = { name: '', make: '', model_year: '' };

/** A narrow screen (a phone) gets rows, not a table. */
const onPhone = computed(() => props.componentEnvironment.width < 640);

const search = ref('');
const sort = ref<{ key: string; dir: 'asc' | 'desc' }>({ key: 'name', dir: 'asc' });

const columns = computed<DataTableColumn<CarListRow>[]>(() => [
    { key: 'name', label: t('car-form-name'), sortable: true },
    { key: 'make', label: t('car-form-make'), sortable: true },
    { key: 'model_year', label: t('car-form-model-year'), sortable: true, align: 'right' },
    { key: 'actions', label: '', width: '96px' },
]);

const isEmpty = computed(() => props.cars.length === 0);
const activeCount = computed(() => (search.value.trim() ? 1 : 0));

const visibleCars = computed(() => {
    const needle = search.value.trim().toLowerCase();
    const matching = props.cars.filter(
        (row) => needle === '' || `${row.name} ${row.make} ${row.model_year}`.toLowerCase().includes(needle),
    );
    const direction = sort.value.dir === 'asc' ? 1 : -1;
    const key = (row: CarListRow) =>
        sort.value.key === 'model_year' ? row.model_year : String(row[sort.value.key as 'name' | 'make']).toLowerCase();

    return [...matching].sort((a, b) => (key(a) < key(b) ? -direction : key(a) > key(b) ? direction : 0));
});
</script>

<template>
    <IndexFrame :title="t('car-index-cars')" :description="t('car-index-every-car-in-the-fleet')">
        <template #icon><Car class="size-5" /></template>
        <template v-if="create_check.refusal === null" #actions>
            <Button @click="creating = true"><Plus class="size-4" />{{ t('car-index-create-car') }}</Button>
        </template>

        <TablePanel v-if="isEmpty" ux-decision="collection-display.can-grow">
            <EmptyState
                :ux-decision="
                    create_check.refusal === null ? 'empty-display.nothing-yet' : 'empty-display.nothing-to-make'
                "
                :icon="Inbox"
                :title="t('car-index-no-cars-yet')"
                :description="
                    create_check.refusal === null
                        ? t('car-index-create-the-first-one')
                        : t('car-index-cars-show-up-here')
                "
            >
                <Button v-if="create_check.refusal === null" @click="creating = true"
                    ><Plus class="size-4" />{{ t('car-index-create-car') }}</Button
                >
            </EmptyState>
        </TablePanel>

        <TablePanel v-else ux-decision="collection-display.can-grow">
            <template #toolbar>
                <FilterBar
                    v-model:search="search"
                    searchable
                    :search-placeholder="t('car-index-search')"
                    :search-aria-label="t('car-index-search')"
                    :active-count="activeCount"
                    @clear-all="search = ''"
                />
            </template>

            <EmptyState
                v-if="visibleCars.length === 0"
                ux-decision="empty-display.nothing-matches"
                :icon="SearchX"
                :title="t('car-index-no-match-title')"
                :description="t('car-index-no-match-description')"
            >
                <Button variant="outline" @click="search = ''">{{ t('car-index-clear-all') }}</Button>
            </EmptyState>
            <!-- On a phone the answer is rows with the search above, and a tap on a row opens it (`collection-display.can-grow@phone`): no table to cut off. -->
            <ul v-else-if="onPhone" class="divide-y divide-border" data-testid="car-rows">
                <ListRow
                    v-for="car in visibleCars"
                    :key="car.id"
                    clickable
                    :title="car.name"
                    :subtitle="`${car.make}, ${car.model_year}`"
                    @click="emit('open', car.id)"
                >
                    <template #trailing
                        ><ChevronRight class="size-4 text-muted-foreground" aria-hidden="true"
                    /></template>
                </ListRow>
            </ul>
            <DataTable
                v-else
                :rows="visibleCars"
                :columns="columns"
                row-key="id"
                :sort="sort"
                @sort="(key, dir) => (sort = { key, dir })"
                @row-click="(row) => emit('open', row.id)"
            >
                <template #cell-name="{ row }"
                    ><span class="font-medium text-foreground">{{ row.name }}</span></template
                >
                <template #cell-actions="{ row }">
                    <div class="flex justify-end" @click.stop @keydown.stop>
                        <Button
                            variant="outline"
                            size="sm"
                            data-ux-decision="row-actions-display.one"
                            @click="emit('open', row.id)"
                            >{{ t('car-index-open') }}</Button
                        >
                    </div>
                </template>
            </DataTable>

            <template #footer>
                <TablePanelFooter
                    :count="visibleCars.length"
                    :count-label="t('car-index-count-label', { count: visibleCars.length })"
                />
            </template>
        </TablePanel>

        <CarFormDialog
            v-model="creating"
            mode="create"
            :values="emptyCar"
            :errors="errors"
            :processing="processing"
            :component-environment="componentEnvironment"
            @submit="(values) => emit('submit', values)"
        />
    </IndexFrame>
</template>
