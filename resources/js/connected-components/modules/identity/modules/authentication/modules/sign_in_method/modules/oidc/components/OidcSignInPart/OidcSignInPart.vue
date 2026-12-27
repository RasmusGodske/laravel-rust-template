<script setup lang="ts">
import type { SignInPartProps } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { OidcSignInPart as PureOidcSignInPart } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/components/OidcSignInPart';
import type { OidcSignInPartData } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/components/OidcSignInPart';

/** The connected twin of the OpenID Connect part of the sign-in page: a provider's button leads to another site, a whole page load, not an Inertia visit. */
const props = defineProps<SignInPartProps<OidcSignInPartData>>();
function loadWholePage(href: string) {
    window.location.href = href;
}
</script>

<template>
    <PureOidcSignInPart v-bind="props" @provider="loadWholePage" />
</template>
