import { defineSignInPart } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { passwordSignInPartData } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/password/components/PasswordSignInPart';
import PasswordSignInPart from './components/PasswordSignInPart/PasswordSignInPart.vue';

/** The password's part of the sign-in page, found by the page from this folder by its key. */
export default defineSignInPart({ key: 'password', component: PasswordSignInPart, parse: passwordSignInPartData });
