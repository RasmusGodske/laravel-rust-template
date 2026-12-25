<!--
Purpose: New service account
Who: an admin of this service, setting up a machine that will act on its behalf.
Job: make one service account.
Reasons, in order:
  1. Give it a name that says what it is for.
Not here: its tokens (made after, from the list).
-->
<script setup lang="ts">
import { Bot } from 'lucide-vue-next';
import { ref } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
import { FormPanel } from '@/stock-components/patterns/FormPanel';
import { IndexFrame } from '@/stock-components/patterns/IndexFrame';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityServiceAccountServiceAccountNew } from '@/domain-components/modules/identity/modules/service_account/generated/pages';

import { useTranslate } from '@/domain-components/modules/identity/modules/service_account/generated/translations';

const props = defineProps<
    IdentityServiceAccountServiceAccountNew & {
        errors: Partial<Record<'name', string>>;
        processing: boolean;
        componentEnvironment: ComponentEnvironment;
    }
>();
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{
    create: [name: string];
}>();

const name = ref('');
</script>

<template>
    <IndexFrame
        :title="t('identity-service-account-service-accounts-new-service-account')"
        :description="t('identity-service-account-service-accounts-new-description')"
    >
        <template #icon><Bot class="size-5" /></template>
        <FormPanel
            v-if="create_check.refusal === null"
            :submit-label="t('identity-service-account-service-accounts-create')"
            :processing="processing"
            @submit="emit('create', name)"
        >
            <FormField
                :label="t('identity-service-account-service-accounts-name')"
                :hint="t('identity-service-account-service-accounts-name-hint')"
                :error="errors.name"
                required
            >
                <TextInput v-model="name" />
            </FormField>
        </FormPanel>
        <p v-else class="text-sm text-muted-foreground">{{ create_check.refusal.message }}</p>
    </IndexFrame>
</template>
