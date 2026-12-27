import { defineSignInPart } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import {
    PasswordSignUpPart,
    passwordSignUpPartData,
} from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/modules/password/components/PasswordSignUpPart';

/** The password's part of the sign-up page, found by the page from this folder by its key. It makes no request of its own, so it is the pure component. */
export default defineSignInPart({ key: 'password', component: PasswordSignUpPart, parse: passwordSignUpPartData });
