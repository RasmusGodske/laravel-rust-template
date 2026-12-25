<script setup lang="ts">
import { Users, Plus } from 'lucide-vue-next';
import { IndexFrame } from '@/stock-components/patterns/IndexFrame';
import { TablePanel, TablePanelFooter } from '@/stock-components/patterns/TablePanel';
import { DataTable } from '@/stock-components/patterns/DataTable';
import { FilterBar } from '@/stock-components/patterns/FilterBar';
import { Button } from '@/stock-components/primitives/Button';
import { indexFrameDemoRows, indexFrameDemoWords as words, indexFrameHeader } from '../IndexFrame.fixtures';

const columns = [
    { key: 'name', label: 'Name' },
    { key: 'company', label: 'Company' },
    { key: 'lastContact', label: 'Last contact' },
];
</script>

<template>
    <div class="bg-background-app px-9 pt-6">
        <IndexFrame v-bind="indexFrameHeader">
            <template #icon><Users class="size-5" /></template>
            <template #actions><Button><Plus class="size-4" />{{ words.newContact }}</Button></template>
            <TablePanel ux-decision="collection-display.can-grow">
                <template #toolbar><FilterBar searchable :searchPlaceholder="words.searchContacts" :searchAriaLabel="words.searchContacts" /></template>
                <DataTable :rows="[...indexFrameDemoRows]" :columns="columns" rowKey="id" />
                <template #footer><TablePanelFooter :count="3" :countLabel="words.contacts" /></template>
            </TablePanel>
        </IndexFrame>
    </div>
</template>
