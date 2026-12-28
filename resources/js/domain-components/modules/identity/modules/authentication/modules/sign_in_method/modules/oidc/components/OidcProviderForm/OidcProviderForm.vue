<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { Badge } from '@/stock-components/primitives/Badge';
import { Button } from '@/stock-components/primitives/Button';
import { Switch } from '@/stock-components/primitives/Switch';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { OidcProviderRow } from '../../generated/pages';

import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/generated/translations';

type Fields =
    'key' | 'label' | 'issuer' | 'client_id' | 'client_secret' | 'groups_claim' | 'admin_group' | 'email_domains';
type ErrorFields = Fields | 'active';
type Values = Record<Fields, string> & { active: boolean };

const props = defineProps<{
    /** The provider being changed; none when one is being added. */
    provider?: OidcProviderRow;
    /** The deployment sets it: every field is greyed and nothing is saved here. */
    readonly?: boolean;
    errors: Partial<Record<ErrorFields, string>>;
    processing: boolean;
    componentEnvironment: ComponentEnvironment;
}>();
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{
    save: [values: Values];
}>();

const active = ref(props.provider?.active ?? true);
const values = reactive<Omit<Values, 'active'>>({
    key: props.provider?.key ?? '',
    label: props.provider?.label ?? '',
    issuer: props.provider?.issuer ?? '',
    client_id: props.provider?.client_id ?? '',
    client_secret: '',
    groups_claim: props.provider?.groups_claim ?? 'groups',
    admin_group: props.provider?.admin_group ?? '',
    email_domains: props.provider?.email_domains ?? '',
});

/** The key is chosen once and never changed: people's links hang on it. */
const adding = computed(() => props.provider === undefined);

const fields = computed<
    { key: Fields; label: string; description: string; kind: 'text' | 'secret'; locked: boolean }[]
>(() => [
    {
        key: 'label',
        label: t('identity-authentication-sign-in-method-oidc-provider-label-label'),
        description: t('identity-authentication-sign-in-method-oidc-provider-label-description'),
        kind: 'text',
        locked: false,
    },
    {
        key: 'key',
        label: t('identity-authentication-sign-in-method-oidc-provider-key-label'),
        description: t('identity-authentication-sign-in-method-oidc-provider-key-description'),
        kind: 'text',
        locked: !adding.value,
    },
    {
        key: 'issuer',
        label: t('identity-authentication-sign-in-method-oidc-provider-issuer-label'),
        description: t('identity-authentication-sign-in-method-oidc-provider-issuer-description'),
        kind: 'text',
        locked: false,
    },
    {
        key: 'client_id',
        label: t('identity-authentication-sign-in-method-oidc-provider-client-id-label'),
        description: t('identity-authentication-sign-in-method-oidc-provider-client-id-description'),
        kind: 'text',
        locked: false,
    },
    {
        key: 'client_secret',
        label: t('identity-authentication-sign-in-method-oidc-provider-client-secret-label'),
        description: t('identity-authentication-sign-in-method-oidc-provider-client-secret-description'),
        kind: 'secret',
        locked: false,
    },
    {
        key: 'groups_claim',
        label: t('identity-authentication-sign-in-method-oidc-provider-groups-claim-label'),
        description: t('identity-authentication-sign-in-method-oidc-provider-groups-claim-description'),
        kind: 'text',
        locked: false,
    },
    {
        key: 'admin_group',
        label: t('identity-authentication-sign-in-method-oidc-provider-admin-group-label'),
        description: t('identity-authentication-sign-in-method-oidc-provider-admin-group-description'),
        kind: 'text',
        locked: false,
    },
    {
        key: 'email_domains',
        label: t('identity-authentication-sign-in-method-oidc-provider-email-domains-label'),
        description: t('identity-authentication-sign-in-method-oidc-provider-email-domains-description'),
        kind: 'text',
        locked: false,
    },
]);

const hintOf = (description: string): string =>
    props.readonly ? t('identity-authentication-sign-in-method-oidc-provider-set-by-the-deployment') : description;
</script>

<template>
    <form
        class="flex max-w-xl flex-col gap-5 rounded-lg border border-border bg-card p-6"
        @submit.prevent="emit('save', { ...values, active })"
    >
        <FormField
            :label="t('identity-authentication-sign-in-method-oidc-provider-active-label')"
            :hint="hintOf(t('identity-authentication-sign-in-method-oidc-provider-active-description'))"
            :error="errors.active"
        >
            <Switch v-model="active" :disabled="readonly" />
        </FormField>
        <FormField
            v-for="field in fields"
            :key="field.key"
            :label="field.label"
            :hint="hintOf(field.description)"
            :error="errors[field.key]"
        >
            <div v-if="field.kind === 'secret'" class="flex items-center gap-3">
                <Badge v-if="provider" dot :intent="provider.secret_is_set ? 'success' : 'neutral'">{{
                    provider.secret_is_set
                        ? t('identity-authentication-sign-in-method-oidc-provider-secret-is-set')
                        : t('identity-authentication-sign-in-method-oidc-provider-secret-is-not-set')
                }}</Badge>
                <TextInput
                    v-model="values.client_secret"
                    type="password"
                    autocomplete="new-password"
                    :disabled="readonly"
                />
            </div>
            <TextInput v-else v-model="values[field.key]" autocomplete="off" :disabled="readonly || field.locked" />
        </FormField>
        <div v-if="!readonly">
            <Button type="submit" :loading="processing">{{
                adding
                    ? t('identity-authentication-sign-in-method-oidc-provider-add')
                    : t('identity-authentication-sign-in-method-oidc-provider-save')
            }}</Button>
        </div>
    </form>
</template>
