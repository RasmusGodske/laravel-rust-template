<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { router } from '@inertiajs/vue3';
import AppLayout from '@/connected-components/modules/web_shell/modules/app/components/AppLayout.vue';
import { ConsentPurePage } from '@/domain-components/modules/mcp/modules/app/pages/ConsentPurePage';
import { decide } from '@/domain-components/modules/mcp/modules/app/generated/actions/handlers/web';
import type { McpAppConsent } from '@/domain-components/modules/mcp/modules/app/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<McpAppConsent>();

function decideNow(approve: boolean) {
    router.visit(decide(), {
        data: {
            client_id: props.client_id,
            redirect_uri: props.redirect_uri,
            code_challenge: props.code_challenge,
            state: props.state ?? undefined,
            approve,
        },
    });
}
defineOptions({
    layout: (props: McpAppConsent) => [
        AppLayout,
        { title: props.breadcrumbs.at(-1)?.label ?? '', breadcrumbs: props.breadcrumbs },
    ],
});
</script>

<template>
    <ConsentPurePage v-bind="props" :component-environment="environment" @decide="decideNow" />
</template>
