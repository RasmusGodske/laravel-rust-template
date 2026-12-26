import { defineSignInPart } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { oidcSignInPartData } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/oidc/components/OidcSignInPart';
import OidcSignInPart from './components/OidcSignInPart/OidcSignInPart.vue';

/** The OpenID Connect part of the sign-in page, found by the page from this folder by its key. */
export default defineSignInPart({ key: 'oidc', component: OidcSignInPart, parse: oidcSignInPartData });
