<script setup lang="ts">
import { computed, provide, ref } from 'vue';
import type { Component } from 'vue';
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
    answerCount: number;
    errors?: Record<string, string>;
    componentEnvironment: ComponentEnvironment;
}>();
const t = useTranslate(() => props.componentEnvironment);

const email = ref('');

const senders: Array<() => void> = [];
provide(emailGroupKey, {
    onSubmit(send) {
        senders.push(send);
        return () => senders.splice(senders.indexOf(send), 1);
    },
});

function submit() {
    senders[0]?.();
}

const known = (way: SignInRegistryWay): Component | null => props.parts[way.key]?.component ?? null;
</script>

<template>
    <form class="flex flex-col gap-4" data-testid="email-group" @submit.prevent="submit">
        <FormField :label="t('identity-authentication-sign-in-method-sign-in-email')" :error="errors?.email">
            <TextInput
                v-model="email"
                type="email"
                name="email"
                :autocomplete="fillsTheField === true ? 'username webauthn' : 'username'"
            />
        </FormField>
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
    </form>
</template>
