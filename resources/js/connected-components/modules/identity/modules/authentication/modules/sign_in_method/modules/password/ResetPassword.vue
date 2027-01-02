<script setup lang="ts">
import { computed } from 'vue';
import { useGuestSend } from '../../useGuestSend';
import { useComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { router, usePage } from '@inertiajs/vue3';
import PublicLayout from '@/connected-components/modules/web_shell/modules/public/components/PublicLayout.vue';
import { ResetPasswordPurePage } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/password/pages/ResetPasswordPurePage';
import { reset } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/password/generated/actions/handlers/web';
import type { IdentityAuthenticationSignInMethodPasswordResetPassword } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/password/generated/pages';

const environment = useComponentEnvironment();
const page = usePage();
/** What the server refused at each field. */
const errors = computed(() => (page.props.errors ?? {}) as Record<string, string>);
const { send, answerCount, processing } = useGuestSend();
const props = defineProps<IdentityAuthenticationSignInMethodPasswordResetPassword>();
defineOptions({ layout: [PublicLayout] });
</script>

<template>
    <ResetPasswordPurePage
        v-bind="props"
        :errors="errors"
        :component-environment="environment"
        :answer-count="answerCount"
        :processing="processing"
        @submit="(password) => send(reset(props.token), { password })"
    />
</template>
