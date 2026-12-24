<script setup lang="ts">
import { router } from '@inertiajs/vue3';
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import AppLayout from '@/connected-components/modules/web_shell/modules/app/components/AppLayout.vue';
import { PersonFactorsPurePage } from '@/domain-components/modules/identity/modules/authentication/modules/factor/pages/PersonFactorsPurePage';
import { resetPersonFactors } from '@/domain-components/modules/identity/modules/authentication/modules/factor/generated/actions/handlers/web';
import type { IdentityAuthenticationFactorPersonFactors } from '@/domain-components/modules/identity/modules/authentication/modules/factor/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<IdentityAuthenticationFactorPersonFactors>();
defineOptions({
    layout: (props: IdentityAuthenticationFactorPersonFactors) => [
        AppLayout,
        { title: props.breadcrumbs.at(-1)?.label ?? '', breadcrumbs: props.breadcrumbs, titleInBar: false },
    ],
});
</script>

<template>
    <PersonFactorsPurePage
        v-bind="props"
        :component-environment="environment"
        @retire="(factorId) => router.visit(resetPersonFactors(props.user_id), { data: { factor_id: factorId } })"
        @reset-all="router.visit(resetPersonFactors(props.user_id))"
    />
</template>
