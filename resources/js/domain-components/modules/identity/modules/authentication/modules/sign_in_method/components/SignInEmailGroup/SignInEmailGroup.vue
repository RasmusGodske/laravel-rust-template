<script setup lang="ts">
import { computed, nextTick, onMounted, provide, ref, watch } from 'vue';
import type { Component } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { SignInRegistryWay } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_registry/generated/pages';
import { emailGroupKey } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import type { SignInParts } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/generated/translations';

/**
 * The email group of the sign-in page: the field that every way taking an address shares, and the parts of those ways. It owns the address: no way owns it, and
 * none knows another. It names no method; it places the parts it is given.
 */
const props = defineProps<{
    /** The ways of the group, in order. */
    ways: SignInRegistryWay[];
    parts: SignInParts;
    /** Whether some way of the page (of this group or of one press) can fill the address field by itself: the field then tells the browser to offer it. */
    fillsTheField?: boolean;
    /** Whether the address is asked first, and the ways follow on a second step. */
    emailFirst?: boolean;
    /** Step two: the address that was typed on step one. */
    stepTwoEmail?: string | null;
    /** An address to start with (an invitation link). */
    emailHint?: string;
    answerCount: number;
    errors?: Record<string, string>;
    componentEnvironment: ComponentEnvironment;
}>();
const emit = defineEmits<{ continue: [email: string]; anotherEmail: [] }>();
const t = useTranslate(() => props.componentEnvironment);

const email = ref(props.stepTwoEmail ?? props.emailHint ?? '');
watch(
    () => [props.stepTwoEmail, props.emailHint],
    () => (email.value = props.stepTwoEmail ?? props.emailHint ?? ''),
);

/** On the first step of an email-first page, only the address and Continue; otherwise the ways stand with the address. */
const onStepOne = computed(() => props.emailFirst === true && (props.stepTwoEmail ?? null) === null);

/** On step two the person has just typed the address: the cursor goes to the first field they have left to fill in (the password). */
const form = ref<HTMLFormElement | null>(null);
function focusTheNextField() {
    form.value?.querySelector<HTMLInputElement>('input:not([readonly]):not([aria-hidden="true"])')?.focus();
}
onMounted(() => {
    if (props.stepTwoEmail) focusTheNextField();
});
watch(
    () => props.stepTwoEmail,
    async (address) => {
        if (!address) return;
        await nextTick();
        focusTheNextField();
    },
);

const senders: Array<() => void> = [];
provide(emailGroupKey, {
    onSubmit(send) {
        senders.push(send);
        return () => senders.splice(senders.indexOf(send), 1);
    },
});

function submit() {
    if (onStepOne.value) emit('continue', email.value);
    else senders[0]?.();
}

const known = (way: SignInRegistryWay): Component | null => props.parts[way.key]?.component ?? null;
</script>

<template>
    <form ref="form" class="flex flex-col gap-4" data-testid="email-group" @submit.prevent="submit">
        <div v-if="stepTwoEmail" class="flex items-baseline justify-between gap-2">
            <p class="min-w-0 truncate text-sm font-medium text-foreground" data-testid="chosen-email">
                {{ stepTwoEmail }}
            </p>
            <Button variant="link" size="inline" class="text-sm" @click="emit('anotherEmail')">{{
                t('identity-authentication-sign-in-method-sign-in-use-another-email')
            }}</Button>
        </div>
        <p
            v-if="stepTwoEmail && (errors?.provider || errors?.email)"
            class="text-sm text-destructive"
            role="alert"
            data-testid="provider-error"
        >
            {{ errors.provider ?? errors.email }}
        </p>
        <FormField
            v-if="!stepTwoEmail"
            :label="t('identity-authentication-sign-in-method-sign-in-email')"
            :error="errors?.email"
        >
            <TextInput
                v-model="email"
                type="email"
                name="email"
                :autocomplete="fillsTheField === true ? 'username webauthn' : 'username'"
            />
        </FormField>
        <!-- On step two the address stays in the form as the username, for a password manager. -->
        <TextInput
            v-else
            :model-value="stepTwoEmail"
            type="email"
            name="email"
            autocomplete="username"
            class="sr-only"
            tabindex="-1"
            aria-hidden="true"
            readonly
        />
        <Button v-if="onStepOne" type="submit" class="w-full">{{
            t('identity-authentication-sign-in-method-sign-in-continue')
        }}</Button>
        <template v-else>
            <template v-for="(way, index) in ways" :key="way.key">
                <component
                    :is="known(way)"
                    v-if="known(way) && parts[way.key].parse(way.data) !== null"
                    :data="parts[way.key].parse(way.data)"
                    :email="email"
                    :primary="index === 0"
                    :answer-count="answerCount"
                    :errors="errors ?? {}"
                    :component-environment="componentEnvironment"
                />
                <p v-else class="text-sm text-destructive" role="alert" data-testid="way-without-part">
                    {{ t('identity-authentication-sign-in-method-sign-in-a-way-could-not-be-shown', { way: way.key }) }}
                </p>
            </template>
        </template>
    </form>
</template>
