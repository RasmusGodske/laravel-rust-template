<script setup lang="ts">
import { Button } from '@/stock-components/primitives/Button';
import { PageHeader } from '@/stock-components/patterns/PageHeader';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { McpAppConsent } from '@/domain-components/modules/mcp/modules/app/generated/pages';

defineProps<McpAppConsent & { componentEnvironment: ComponentEnvironment }>();

const emit = defineEmits<{ decide: [approve: boolean] }>();
</script>

<template>
    <section class="mx-auto flex max-w-md flex-col gap-6">
        <PageHeader title="Connect an app" :description="`${client_name} asks to act as you.`" />
        <p class="text-sm text-muted-foreground">
            It will be able to do what you can do in this app, and everything it does is logged with its name beside
            yours. You can disconnect it at any time under Security.
        </p>
        <div class="flex gap-2">
            <Button @click="emit('decide', true)">Allow</Button>
            <Button variant="outline" @click="emit('decide', false)">Refuse</Button>
        </div>
    </section>
</template>
