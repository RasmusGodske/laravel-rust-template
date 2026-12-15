<script setup lang="ts">
import { PanelLeft } from 'lucide-vue-next';
import { useSidebar } from '@/stock-components/ui/sidebar';
import { Button } from '@/stock-components/primitives/Button';

import { useInjectedTranslate } from '@/stock-components/lib/translations.generated';

defineProps({});

const { toggleSidebar } = useSidebar();

const t = useInjectedTranslate();
</script>

<template>
    <Button data-sidebar="trigger" variant="ghost" size="icon" class="h-7 w-7 shrink-0" @click="toggleSidebar">
        <PanelLeft />
        <span class="sr-only">{{ t('stock-app-shell-sidebar-toggle-toggle-sidebar') }}</span>
    </Button>
</template>
