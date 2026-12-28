<!--
Purpose: Sign in
Who: a person coming to this service, with or without an account.
Job: sign in.
Reasons, in order:
  1. Sign in with the way they use: the ways of one press first (a provider, a passkey), then the email and the ways that take it (a password, a link).
  2. Say so plainly when no way to sign in works.
Not here: making an account (Sign up, only where it is open).
UX decisions: unavailable-display.never-allowed, empty-display.nothing-to-make, action-feedback.failed, action-feedback.worked, new-thing-wording.made-now
-->
<script setup lang="ts">
import { computed } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { Callout } from '@/stock-components/primitives/Callout';
import { GuestFrame } from '@/stock-components/patterns/GuestFrame';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityAuthenticationSignInMethodSignIn } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/pages';
import { SignInEmailGroup } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/components/SignInEmailGroup';
import type { SignInParts } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/translations';

const props = defineProps<
    IdentityAuthenticationSignInMethodSignIn & {
        /** The part of the page of each method, by key: found by the connected page in each method's own folder. */
        parts: SignInParts;
        componentEnvironment: ComponentEnvironment;
        /** Counts the server's answers: each one empties the password and nothing else, so a failed send keeps what was typed. */ answerCount?: number;
        /** What the server refused at each field, by the field's name. */
        errors?: Record<string, string>;
    }
>();
const t = useTranslate(() => props.componentEnvironment);
const emit = defineEmits<{ continue: [email: string]; anotherEmail: []; signUp: [] }>();

const onePress = computed(() => props.ways.filter((way) => way.group === 'one_press'));
const withEmail = computed(() => props.ways.filter((way) => way.group === 'email'));
const knownPart = (key: string) => props.parts[key] ?? null;
/** The line between the groups is there only when both are. A group with no way takes its line with it. */
const showLine = computed(() => onePress.value.length > 0 && withEmail.value.length > 0 && !props.email);
</script>

<template>
    <GuestFrame :title="t('identity-authentication-sign-in-method-sign-in-sign-in')">
        <Callout v-if="nothing_works_message" intent="warning" data-testid="nothing-works">{{
            nothing_works_message
        }}</Callout>
        <template v-if="!email">
            <div v-if="onePress.length > 0" class="flex flex-col gap-2" data-testid="one-press-group">
                <template v-for="way in onePress" :key="way.key">
                    <component
                        :is="knownPart(way.key)?.component"
                        v-if="knownPart(way.key) && knownPart(way.key)?.parse(way.data) !== null"
                        :data="knownPart(way.key)?.parse(way.data)"
                        email=""
                        :primary="false"
                        :answer-count="answerCount ?? 0"
                        :component-environment="componentEnvironment"
                    />
                    <p v-else class="text-sm text-destructive" role="alert" data-testid="way-without-part">
                        {{
                            t('identity-authentication-sign-in-method-sign-in-a-way-could-not-be-shown', {
                                way: way.key,
                            })
                        }}
                    </p>
                </template>
            </div>
            <p v-if="errors?.provider" class="text-sm text-destructive" role="alert" data-testid="provider-error">
                {{ errors.provider }}
            </p>
            <div
                v-if="showLine"
                class="flex items-center gap-3 text-xs text-muted-foreground"
                data-testid="or-with-your-email"
            >
                <span class="h-px flex-1 bg-border" />
                <span>{{ t('identity-authentication-sign-in-method-sign-in-or-with-your-email') }}</span>
                <span class="h-px flex-1 bg-border" />
            </div>
        </template>
        <SignInEmailGroup
            v-if="withEmail.length > 0"
            :ways="withEmail"
            :parts="parts"
            :fills-the-field="ways.some((way) => way.fills_email_field)"
            :email-first="email_first"
            :step-two-email="email"
            :email-hint="email_hint"
            :answer-count="answerCount ?? 0"
            :errors="errors ?? {}"
            :component-environment="componentEnvironment"
            @continue="(address) => emit('continue', address)"
            @another-email="emit('anotherEmail')"
        />
        <Button v-if="sign_up_check.refusal === null" variant="ghost" @click="emit('signUp')">{{
            t('identity-authentication-sign-in-method-sign-in-create-an-account')
        }}</Button>
    </GuestFrame>
</template>
