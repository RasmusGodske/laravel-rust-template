<script setup lang="ts">
import { useGuestSend } from './useGuestSend';
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import PublicLayout from '@/connected-components/modules/web_shell/modules/public/components/PublicLayout.vue';
import { SignUpPurePage } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/pages/SignUpPurePage';
import { signUp } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/actions/handlers/web';
import type { IdentityAuthenticationSignInMethodSignUp } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/pages';

const environment = useComponentEnvironment();
const { send, answerCount } = useGuestSend();
const props = defineProps<IdentityAuthenticationSignInMethodSignUp>();
defineOptions({ layout: [PublicLayout] });
</script>

<template>
    <SignUpPurePage
        v-bind="props"
        :component-environment="environment"
        :answer-count="answerCount"
        @submit="(name, email, password) => send(signUp(), { name, email, password: password || undefined })"
    />
</template>
