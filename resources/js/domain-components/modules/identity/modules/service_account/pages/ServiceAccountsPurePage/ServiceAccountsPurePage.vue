<script setup lang="ts">
import { reactive, ref } from 'vue';
import { Banner } from '@/stock-components/primitives/Banner';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { PageHeader } from '@/stock-components/patterns/PageHeader';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityServiceAccountServiceAccounts } from '@/domain-components/modules/identity/modules/service_account/generated/pages';

import { useTranslate } from '@/domain-components/modules/identity/modules/service_account/generated/translations';

const props = defineProps<IdentityServiceAccountServiceAccounts & { componentEnvironment: ComponentEnvironment }>();
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{
    create: [name: string];
    disable: [id: string];
    enable: [id: string];
    createToken: [id: string, name: string, expiresInDays: number];
}>();

const name = ref('');
const token = reactive({ name: 'deploy', days: '90' });
</script>

<template>
    <section class="flex flex-col gap-8">
        <PageHeader
            :title="t('identity-service-account-service-accounts-service-accounts')"
            :description="t('identity-service-account-service-accounts-machines-that-act-on-their')"
        />
        <Banner v-if="new_secret" intent="success"
            >{{ t('identity-service-account-service-accounts-copy-this-token-now-it') }}
            <code>{{ new_secret }}</code></Banner
        >
        <ul class="divide-y divide-border rounded-lg border border-border bg-card">
            <li
                v-for="account in accounts"
                :key="account.id"
                class="flex flex-wrap items-center justify-between gap-4 px-4 py-3"
            >
                <span class="font-medium text-foreground">{{
                    account.disabled
                        ? t('identity-service-account-service-accounts-name-disabled', { name: account.name })
                        : account.name
                }}</span>
                <div class="flex gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        @click="emit('createToken', account.id, token.name, Number(token.days))"
                        >{{ t('identity-service-account-service-accounts-make-a-token') }}</Button
                    >
                    <Button v-if="account.disabled" variant="outline" size="sm" @click="emit('enable', account.id)">{{
                        t('identity-service-account-service-accounts-enable')
                    }}</Button>
                    <Button v-else variant="outline" size="sm" @click="emit('disable', account.id)">{{
                        t('identity-service-account-service-accounts-disable')
                    }}</Button>
                </div>
            </li>
        </ul>
        <form class="flex items-end gap-2" @submit.prevent="emit('create', name)">
            <FormField :label="t('identity-service-account-service-accounts-new-service-account')" required>
                <TextInput v-model="name" />
            </FormField>
            <Button type="submit">{{ t('identity-service-account-service-accounts-create') }}</Button>
        </form>
    </section>
</template>
