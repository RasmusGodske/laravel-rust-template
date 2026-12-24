<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { useForm } from '@inertiajs/vue3';
import AppLayout from '@/connected-components/modules/web_shell/modules/app/components/AppLayout.vue';
import { ProfilePurePage } from '@/domain-components/modules/identity/modules/user/pages/ProfilePurePage';
import { updateProfile } from '@/domain-components/modules/identity/modules/user/generated/actions/handlers/web';
import type { IdentityUserProfile } from '@/domain-components/modules/identity/modules/user/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<IdentityUserProfile>();
const form = useForm({ name: props.name });

function save(name: string) {
    form.name = name;
    form.submit(updateProfile());
}

defineOptions({
    layout: (props: IdentityUserProfile) => [
        AppLayout,
        { title: props.breadcrumbs.at(-1)?.label ?? '', breadcrumbs: props.breadcrumbs, titleInBar: false },
    ],
});
</script>

<template>
    <ProfilePurePage
        v-bind="props"
        :component-environment="environment"
        :errors="form.errors"
        :processing="form.processing"
        @submit="save"
    />
</template>
