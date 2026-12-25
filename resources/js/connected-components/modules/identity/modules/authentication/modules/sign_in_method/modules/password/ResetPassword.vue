<script setup lang="ts">
import { useGuestSend } from '../../useGuestSend';
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { router } from '@inertiajs/vue3';
import PublicLayout from '@/connected-components/modules/web_shell/modules/public/components/PublicLayout.vue';
import { ResetPasswordPurePage } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/password/pages/ResetPasswordPurePage';
import { reset } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/password/generated/actions/handlers/web';
import type { IdentityAuthenticationSignInMethodPasswordResetPassword } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/password/generated/pages';

const environment = useComponentEnvironment();
const { send, answerCount } = useGuestSend();
const props = defineProps<IdentityAuthenticationSignInMethodPasswordResetPassword>();
defineOptions({ layout: [PublicLayout] });
</script>

<template>
    <ResetPasswordPurePage
        v-bind="props"
        :component-environment="environment"
        :answer-count="answerCount"
        @submit="(password) => send(reset(props.token), { password })"
    />
</template>
