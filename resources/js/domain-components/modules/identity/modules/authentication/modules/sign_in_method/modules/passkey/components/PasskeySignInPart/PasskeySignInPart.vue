<script setup lang="ts">
import { Button } from '@/stock-components/primitives/Button';
import type { SignInPartProps } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/passkey/generated/translations';

/** The passkey's part of the sign-in page: one press. The connected twin also offers the passkey inside the email field where the browser can. */
const props = defineProps<SignInPartProps<Record<string, never>>>();
const emit = defineEmits<{ press: [] }>();
const t = useTranslate(() => props.componentEnvironment);
</script>

<template>
    <Button variant="outline" size="lg" class="w-full" data-testid="passkey-part" @click="emit('press')">{{
        t('identity-authentication-sign-in-method-passkey-sign-in-part-sign-in-with-a-passkey')
    }}</Button>
</template>
