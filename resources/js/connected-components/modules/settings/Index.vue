<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import AppLayout from '@/connected-components/modules/web_shell/modules/app/components/AppLayout.vue';
import { SettingsIndexPurePage } from '@/domain-components/modules/settings/pages/SettingsIndexPurePage';
import type { SettingsIndex } from '@/domain-components/modules/settings/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<SettingsIndex>();
// A page whose own header says its name: the top bar says nothing, and there is no trail above it.
defineOptions({
    layout: (props: SettingsIndex) => [
        AppLayout,
        { title: props.breadcrumbs.at(-1)?.label ?? '', breadcrumbs: [], titleInBar: false },
    ],
});
</script>

<template>
    <SettingsIndexPurePage v-bind="props" :component-environment="environment" />
</template>
