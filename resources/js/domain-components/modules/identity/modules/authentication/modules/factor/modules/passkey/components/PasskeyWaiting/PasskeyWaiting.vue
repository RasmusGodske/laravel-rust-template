<script setup lang="ts">
import { Button } from '@/stock-components/primitives/Button';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/factor/modules/passkey/generated/translations';

/**
 * What every passkey request shows while it waits for the browser's window (sign in, make one, the second step): that it waits, and a plain Cancel that drops
 * the request. A cancel is not an error, so nothing here is red.
 */
const props = defineProps<{ componentEnvironment: ComponentEnvironment }>();
const emit = defineEmits<{ cancel: [] }>();
const t = useTranslate(() => props.componentEnvironment);
</script>

<template>
    <div class="flex items-center justify-between gap-3" role="status" data-testid="passkey-waiting">
        <p class="text-sm text-muted-foreground">
            {{ t('identity-authentication-factor-passkey-passkey-waiting-waiting-for-your-passkey') }}
        </p>
        <Button type="button" variant="outline" size="sm" data-testid="passkey-cancel" @click="emit('cancel')">{{
            t('identity-authentication-factor-passkey-passkey-waiting-cancel')
        }}</Button>
    </div>
</template>
