<script setup lang="ts">
import { Bot } from 'lucide-vue-next';
import { ref } from 'vue';
import { Button } from '@/stock-components/primitives/Button';
import { TextInput } from '@/stock-components/primitives/TextInput';
import { FormField } from '@/stock-components/patterns/FormField';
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
        <form
            v-if="create_check.refusal === null"
            class="flex max-w-xl flex-col gap-5 rounded-lg border border-border bg-card p-6"
            @submit.prevent="emit('create', name)"
        >
            <FormField :label="t('identity-service-account-service-accounts-name')" :error="errors.name" required>
                <TextInput v-model="name" />
            </FormField>
            <div>
                <Button type="submit" :loading="processing">{{
                    t('identity-service-account-service-accounts-create')
                }}</Button>
            </div>
        </form>
        <p v-else class="text-sm text-muted-foreground">{{ create_check.refusal.message }}</p>
    </IndexFrame>
</template>
