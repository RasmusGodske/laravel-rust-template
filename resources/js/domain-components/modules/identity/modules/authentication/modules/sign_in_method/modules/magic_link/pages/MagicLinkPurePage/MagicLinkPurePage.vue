<!--
Purpose: Sign in with a link
Who: a person who asked for a link and opened it.
Job: finish signing in.
Reasons, in order:
  1. Continue: the link works once.
Not here: asking for a new link (the sign-in page).
UX decisions: action-feedback.failed, action-feedback.worked
-->
<script setup lang="ts">
import { Button } from '@/stock-components/primitives/Button';
import { GuestFrame } from '@/stock-components/patterns/GuestFrame';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityAuthenticationSignInMethodMagicLinkMagicLink } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/magic_link/generated/pages';

import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/magic_link/generated/translations';

const props = defineProps<
    IdentityAuthenticationSignInMethodMagicLinkMagicLink & { componentEnvironment: ComponentEnvironment }
>();
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{ confirm: [] }>();
</script>

<template>
    <GuestFrame
        :title="t('identity-authentication-sign-in-method-magic-link-magic-link-sign-in')"
        :description="t('identity-authentication-sign-in-method-magic-link-magic-link-opening-the-link-does-not')"
    >
        <Button v-if="usable" @click="emit('confirm')">{{
            t('identity-authentication-sign-in-method-magic-link-magic-link-continue')
        }}</Button>
        <p v-else class="text-sm text-muted-foreground">
            {{ t('identity-authentication-sign-in-method-magic-link-magic-link-this-link-no-longer-works') }}
        </p>
    </GuestFrame>
</template>
