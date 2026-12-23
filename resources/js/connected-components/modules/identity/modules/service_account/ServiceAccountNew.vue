<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { useForm } from '@inertiajs/vue3';
import AdminLayout from '@/connected-components/modules/web_shell/modules/admin/components/AdminLayout.vue';
import { ServiceAccountNewPurePage } from '@/domain-components/modules/identity/modules/service_account/pages/ServiceAccountNewPurePage';
import { store } from '@/domain-components/modules/identity/modules/service_account/generated/actions/handlers/web';
import type { IdentityServiceAccountServiceAccountNew } from '@/domain-components/modules/identity/modules/service_account/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<IdentityServiceAccountServiceAccountNew>();
const form = useForm({ name: '' });
// The trail above the page (Service accounts / New service account) is the way back; the page's own header says its name.
defineOptions({
    layout: (props: IdentityServiceAccountServiceAccountNew) => [
        AdminLayout,
        { title: props.breadcrumbs.at(-1)?.label ?? '', breadcrumbs: props.breadcrumbs, titleInBar: false },
    ],
});

function create(name: string) {
    form.name = name;
    form.post(store().url);
}
</script>

<template>
    <ServiceAccountNewPurePage
        v-bind="props"
        :errors="form.errors"
        :processing="form.processing"
        :component-environment="environment"
        @create="create"
    />
</template>
