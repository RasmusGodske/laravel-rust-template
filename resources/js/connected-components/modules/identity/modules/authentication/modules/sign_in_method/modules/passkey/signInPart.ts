import { defineSignInPart } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { passkeySignInPartData } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/passkey/components/PasskeySignInPart';
import PasskeySignInPart from './components/PasskeySignInPart/PasskeySignInPart.vue';

/** The passkey's part of the sign-in page, found by the page from this folder by its key. */
export default defineSignInPart({ key: 'passkey', component: PasskeySignInPart, parse: passkeySignInPartData });
