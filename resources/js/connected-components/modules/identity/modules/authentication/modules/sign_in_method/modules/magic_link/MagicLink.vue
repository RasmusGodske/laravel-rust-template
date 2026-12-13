<script setup lang="ts">
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { router } from '@inertiajs/vue3';
import PublicLayout from '@/connected-components/modules/web_shell/modules/public/components/PublicLayout.vue';
import { MagicLinkPurePage } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/magic_link/pages/MagicLinkPurePage';
import { consume } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/magic_link/generated/actions/handlers/web';
import type { IdentityAuthenticationSignInMethodMagicLinkMagicLink } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/magic_link/generated/pages';

const environment = useComponentEnvironment();
const props = defineProps<IdentityAuthenticationSignInMethodMagicLinkMagicLink>();
defineOptions({ layout: [PublicLayout] });
</script>

<template>
    <MagicLinkPurePage
        v-bind="props"
        :component-environment="environment"
        @confirm="router.visit(consume(props.token))"
    />
</template>
