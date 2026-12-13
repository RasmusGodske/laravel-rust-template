<script setup lang="ts">
import { PanelLeft } from 'lucide-vue-next';
import { useSidebar } from '@/stock-components/ui/sidebar';
import { Button } from '@/stock-components/primitives/Button';

defineProps({});

const { toggleSidebar } = useSidebar();
</script>

<template>
    <Button data-sidebar="trigger" variant="ghost" size="icon" class="h-7 w-7 shrink-0" @click="toggleSidebar">
        <PanelLeft />
        <span class="sr-only">Toggle Sidebar</span>
    </Button>
</template>
