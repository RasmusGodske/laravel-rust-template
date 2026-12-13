<script setup lang="ts">
import { Button } from '@/stock-components/primitives/Button';
import { PageHeader } from '@/stock-components/patterns/PageHeader';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { IdentityAuthenticationSignInMethodMagicLinkMagicLink } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/magic_link/generated/pages';

defineProps<IdentityAuthenticationSignInMethodMagicLinkMagicLink & { componentEnvironment: ComponentEnvironment }>();

const emit = defineEmits<{ confirm: [] }>();
</script>

<template>
    <section class="mx-auto flex max-w-md flex-col gap-6">
        <PageHeader title="Sign in" description="Opening the link does not sign you in: confirm below." />
        <Button v-if="usable" @click="emit('confirm')">Continue</Button>
        <p v-else class="text-sm text-muted-foreground">This link no longer works. Ask for a new one.</p>
    </section>
</template>
