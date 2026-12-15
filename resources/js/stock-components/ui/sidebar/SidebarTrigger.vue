<script setup lang="ts">
import type { HTMLAttributes } from 'vue';
import { PanelLeft } from 'lucide-vue-next';
import { cn } from '@/stock-components/lib/cn';
import { Button } from '@/stock-components/ui/button';
import { useSidebar } from './utils';

import { useInjectedTranslate } from '@/stock-components/lib/translations.generated';

const props = defineProps<{
    class?: HTMLAttributes['class'];
}>();
const t = useInjectedTranslate();


const { toggleSidebar } = useSidebar();
</script>

<template>
    <Button data-sidebar="trigger" data-slot="sidebar-trigger" variant="ghost" size="icon" :class="cn('h-7 w-7', props.class)" @click="toggleSidebar">
        <PanelLeft />
        <span class="sr-only">{{ t('stock-sidebar-trigger-toggle-sidebar') }}</span>
    </Button>
</template>
