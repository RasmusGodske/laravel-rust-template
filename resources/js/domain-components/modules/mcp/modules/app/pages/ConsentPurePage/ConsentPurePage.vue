<!--
Purpose: Connect an app
Who: a person signed in to this service, asked by an app to let it act as them.
Job: decide whether the app may act as them.
Reasons, in order:
  1. Allow it.
  2. Refuse it.
Not here: what the app will do once allowed (it is said in one line above).
-->
<script setup lang="ts">
import { Button } from '@/stock-components/primitives/Button';
import { PageHeader } from '@/stock-components/patterns/PageHeader';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { McpAppConsent } from '@/domain-components/modules/mcp/modules/app/generated/pages';

import { useTranslate } from '@/domain-components/modules/mcp/modules/app/generated/translations';

const props = defineProps<McpAppConsent & { componentEnvironment: ComponentEnvironment }>();
const t = useTranslate(() => props.componentEnvironment);

const emit = defineEmits<{ decide: [approve: boolean] }>();
</script>

<template>
    <section class="mx-auto flex max-w-md flex-col gap-6">
        <PageHeader
            :title="t('mcp-app-consent-connect-an-app')"
            :description="t('mcp-app-consent-asks-to-act-as-you', { client: client_name })"
        />
        <p class="text-sm text-muted-foreground">
            {{ t('mcp-app-consent-it-will-be-able-to') }}
        </p>
        <div class="flex gap-2">
            <Button @click="emit('decide', true)">{{ t('mcp-app-consent-allow') }}</Button>
            <Button variant="outline" @click="emit('decide', false)">{{ t('mcp-app-consent-refuse') }}</Button>
        </div>
    </section>
</template>
