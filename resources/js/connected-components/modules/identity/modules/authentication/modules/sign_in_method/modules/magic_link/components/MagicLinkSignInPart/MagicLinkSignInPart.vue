<script setup lang="ts">
import { useGuestSend } from '../../../../useGuestSend';
import type { SignInPartProps } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { MagicLinkSignInPart as PureMagicLinkSignInPart } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/magic_link/components/MagicLinkSignInPart';
import { request } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/magic_link/generated/actions/handlers/web';

/** The connected twin of the email link's part of the sign-in page: it asks for the link. */
const props = defineProps<SignInPartProps<Record<string, never>>>();
const { send, answerCount } = useGuestSend();
</script>

<template>
    <PureMagicLinkSignInPart
        v-bind="props"
        :answer-count="answerCount"
        @request="(email) => send(request(), { email })"
    />
</template>
