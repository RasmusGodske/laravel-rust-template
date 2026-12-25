<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { router, useForm } from '@inertiajs/vue3';
import { ref, watch } from 'vue';
import AppLayout from '@/connected-components/modules/web_shell/modules/app/components/AppLayout.vue';
import { ServiceAccountsPurePage } from '@/domain-components/modules/identity/modules/service_account/pages/ServiceAccountsPurePage';
import {
    store,
    disable as disableServiceAccount,
    enable as enableServiceAccount,
} from '@/domain-components/modules/identity/modules/service_account/generated/actions/handlers/web';
import { createServiceAccountToken } from '@/domain-components/modules/identity/modules/api_token/generated/actions/handlers/web';
import type { IdentityServiceAccountServiceAccounts } from '@/domain-components/modules/identity/modules/service_account/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<IdentityServiceAccountServiceAccounts>();
// The trail above the page (Settings first) is the way back; the page's own header says its name.
defineOptions({
    layout: (props: IdentityServiceAccountServiceAccounts) => [
        AppLayout,
        { title: props.breadcrumbs.at(-1)?.label ?? '', breadcrumbs: props.breadcrumbs, titleInBar: false },
    ],
});

const creating = ref(false);
const form = useForm({ name: '' });
// What the server refused last time is not shown again when the dialog is opened anew.
watch(creating, (open) => {
    if (open) form.clearErrors();
});
function create(name: string) {
    form.name = name;
    // A refusal stays at the field with the dialog open; an account that is saved closes it.
    form.post(store().url, { onSuccess: () => (creating.value = false) });
}
</script>

<template>
    <ServiceAccountsPurePage
        v-bind="props"
        v-model:creating="creating"
        :component-environment="environment"
        :errors="form.errors"
        :processing="form.processing"
        @create="create"
        @disable="(id) => router.visit(disableServiceAccount(id))"
        @enable="(id) => router.visit(enableServiceAccount(id))"
        @create-token="
            (id, name, days) => router.visit(createServiceAccountToken(id), { data: { name, expires_in_days: days } })
        "
    />
</template>
