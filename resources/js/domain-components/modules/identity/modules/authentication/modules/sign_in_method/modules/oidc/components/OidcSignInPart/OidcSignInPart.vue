<script setup lang="ts">
import { Building2 } from 'lucide-vue-next';
import { Button } from '@/stock-components/primitives/Button';
import type { SignInPartProps } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import type { OidcSignInPartData } from './oidcSignInPartData';
import { useTranslate } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/generated/translations';

/** The OpenID Connect part of the sign-in page: one press for each provider, a whole page load to the provider. */
const props = defineProps<SignInPartProps<OidcSignInPartData>>();
const emit = defineEmits<{ provider: [href: string] }>();
const t = useTranslate(() => props.componentEnvironment);
</script>

<template>
    <div class="flex flex-col gap-2" data-testid="provider-buttons">
        <Button
            v-for="button in data.buttons"
            :key="button.href"
            variant="outline"
            size="lg"
            class="w-full gap-2.5 border-foreground/30"
            @click="emit('provider', button.href)"
            ><Building2 class="size-[18px] shrink-0" aria-hidden="true" /><span>{{
                t('identity-authentication-sign-in-method-oidc-sign-in-part-continue-with', { provider: button.label })
            }}</span></Button
        >
    </div>
</template>
