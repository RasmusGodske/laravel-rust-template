<script setup lang="ts">
import { inject } from 'vue';
import { useGuestSend } from '../../../../useGuestSend';
import { signInPlaceKey } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import type { SignInPartProps } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { PasswordSignInPart as PurePasswordSignInPart } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/password/components/PasswordSignInPart';
import type { PasswordSignInPartData } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/password/components/PasswordSignInPart';
import {
    forgot,
    mobileSignIn,
    signIn,
} from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/password/generated/actions/handlers/web';

/** The connected twin of the password's part of the sign-in page: it sends what the pure part says. */
const props = defineProps<SignInPartProps<PasswordSignInPartData>>();
const { send, answerCount } = useGuestSend();
// On the phone's page the password goes to the phone's sign-in, which leads back to it.
const place = inject(signInPlaceKey, 'web');
</script>

<template>
    <PurePasswordSignInPart
        v-bind="props"
        :answer-count="answerCount"
        @sign-in="(password) => send(place === 'phone' ? mobileSignIn() : signIn(), { email: props.email, password })"
        @forgot="send(forgot(), { email: props.email })"
    />
</template>
