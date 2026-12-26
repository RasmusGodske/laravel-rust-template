<script setup lang="ts">
import { computed, provide } from 'vue';
import { signInPlaceKey } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { signInParts } from './signInParts';
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { router, usePage } from '@inertiajs/vue3';
import MobileLayout from '@/connected-components/modules/web_shell/modules/mobile/components/MobileLayout.vue';
import { MobileSignInPurePage } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/pages/MobileSignInPurePage';
import type { IdentityAuthenticationSignInMethodMobileSignIn } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/pages';

const environment = useComponentEnvironment();
const page = usePage();
/** What the server refused at each field. */
const errors = computed(() => (page.props.errors ?? {}) as Record<string, string>);
provide(signInPlaceKey, 'phone');
const props = defineProps<IdentityAuthenticationSignInMethodMobileSignIn>();

defineOptions({
    layout: (props: IdentityAuthenticationSignInMethodMobileSignIn) => [
        MobileLayout,
        { title: props.breadcrumbs.at(-1)?.label ?? '' },
    ],
});
</script>

<template>
    <MobileSignInPurePage v-bind="props" :component-environment="environment" :parts="signInParts" :errors="errors" />
</template>
