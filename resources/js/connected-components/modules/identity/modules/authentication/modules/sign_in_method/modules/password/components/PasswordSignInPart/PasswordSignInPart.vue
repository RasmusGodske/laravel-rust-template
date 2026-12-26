<script setup lang="ts">
import { useGuestSend } from '../../../../useGuestSend';
import type { SignInPartProps } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { PasswordSignInPart as PurePasswordSignInPart } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/password/components/PasswordSignInPart';
import type { PasswordSignInPartData } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/password/components/PasswordSignInPart';
import {
    forgot,
    signIn,
} from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/password/generated/actions/handlers/web';

/** The connected twin of the password's part of the sign-in page: it sends what the pure part says. */
const props = defineProps<SignInPartProps<PasswordSignInPartData>>();
const { send, answerCount } = useGuestSend();
</script>

<template>
    <PurePasswordSignInPart
        v-bind="props"
        :answer-count="answerCount"
        @sign-in="(password) => send(signIn(), { email: props.email, password })"
        @forgot="send(forgot(), { email: props.email })"
    />
</template>
