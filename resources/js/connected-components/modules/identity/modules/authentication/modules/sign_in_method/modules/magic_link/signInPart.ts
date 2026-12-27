import { defineSignInPart } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { magicLinkSignInPartData } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/magic_link/components/MagicLinkSignInPart';
import MagicLinkSignInPart from './components/MagicLinkSignInPart/MagicLinkSignInPart.vue';

/** The email link's part of the sign-in page, found by the page from this folder by its key. */
export default defineSignInPart({ key: 'magic_link', component: MagicLinkSignInPart, parse: magicLinkSignInPartData });
