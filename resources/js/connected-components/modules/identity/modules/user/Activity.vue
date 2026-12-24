<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import AppLayout from '@/connected-components/modules/web_shell/modules/app/components/AppLayout.vue';
import { ActivityPurePage } from '@/domain-components/modules/identity/modules/user/pages/ActivityPurePage';
import type { IdentityUserActivity } from '@/domain-components/modules/identity/modules/user/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<IdentityUserActivity>();
// The trail above the page (Users / Activity) is the way back; the page's own header says its name.
defineOptions({
    layout: (props: IdentityUserActivity) => [
        AppLayout,
        { title: props.breadcrumbs.at(-1)?.label ?? '', breadcrumbs: props.breadcrumbs, titleInBar: false },
    ],
});
</script>

<template>
    <ActivityPurePage v-bind="props" :component-environment="environment" />
</template>
