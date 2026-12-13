import { PageObject } from '../../../../../../../../../browser/support/PageObject';

/** authentication/SignUp. The page exists only while sign-up is open (`AUTH_SIGN_UP=open` or `both`). */
export class SignUpPage extends PageObject {
    readonly landmark = 'Create an account';
    readonly path = '/auth/sign-up';
}
