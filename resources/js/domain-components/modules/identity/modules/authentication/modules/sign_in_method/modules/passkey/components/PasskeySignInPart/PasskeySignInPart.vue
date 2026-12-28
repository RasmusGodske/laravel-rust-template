<script setup lang="ts">
import { KeyRound } from 'lucide-vue-next';
import { Button } from '@/stock-components/primitives/Button';
import { PasskeyWaiting } from '@/domain-components/modules/identity/modules/authentication/modules/factor/modules/passkey/components/PasskeyWaiting';
import type { SignInPartProps } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/passkey/generated/translations';

/** The passkey's part of the sign-in page: one press. The connected twin also offers the passkey inside the email field where the browser can. */
const props = defineProps<SignInPartProps<Record<string, never>> & { failed?: boolean; waiting?: boolean }>();
const emit = defineEmits<{ press: []; cancel: [] }>();
const t = useTranslate(() => props.componentEnvironment);
</script>

<template>
    <div class="flex flex-col gap-1">
        <PasskeyWaiting v-if="waiting" :component-environment="componentEnvironment" @cancel="emit('cancel')" />
        <Button
            v-else
            variant="outline"
            size="lg"
            class="w-full gap-2.5 border-foreground/30"
            data-testid="passkey-part"
            @click="emit('press')"
            ><KeyRound class="size-[18px] shrink-0" aria-hidden="true" /><span>{{
                t('identity-authentication-sign-in-method-passkey-sign-in-part-sign-in-with-a-passkey')
            }}</span></Button
        >
        <p v-if="failed" class="text-sm text-destructive" role="alert" data-testid="passkey-failed">
            {{ t('identity-authentication-sign-in-method-passkey-sign-in-part-did-not-work') }}
        </p>
    </div>
</template>
