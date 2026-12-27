<!--
Purpose: Sign in on the phone
Who: a person on a phone, coming to this service.
Job: sign in.
Reasons, in order:
  1. Sign in with the way they use.
UX decisions: empty-display.nothing-to-make, action-feedback.failed, action-feedback.worked, unavailable-display.never-allowed
Not here: making an account.
-->
<script setup lang="ts">
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityAuthenticationSignInMethodMobileSignIn } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/pages';
import { SignInEmailGroup } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/components/SignInEmailGroup';
import type { SignInParts } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/translations';

const props = defineProps<
    IdentityAuthenticationSignInMethodMobileSignIn & {
        /** The part of the page of each method, by key: found by the connected page in each method's own folder. */
        parts: SignInParts;
        componentEnvironment: ComponentEnvironment;
        /** Counts the server's answers: each one empties the password and nothing else. */
        answerCount?: number;
        /** What the server refused at each field, by the field's name. */
        errors?: Record<string, string>;
    }
>();
const t = useTranslate(() => props.componentEnvironment);
</script>

<template>
    <section class="flex flex-col gap-4">
        <SignInEmailGroup
            v-if="ways.length > 0"
            :ways="ways"
            :parts="parts"
            :answer-count="answerCount ?? 0"
            :errors="errors ?? {}"
            :component-environment="componentEnvironment"
        />
        <p v-else class="text-sm text-muted-foreground">
            {{ t('identity-authentication-sign-in-method-mobile-sign-in-nothing-here') }}
        </p>
    </section>
</template>
