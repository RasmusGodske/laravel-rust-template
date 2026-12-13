import { PageObject } from '../../../../../../../../../../../browser/support/PageObject';

/** authentication/ResetPassword: where a reset link leads. */
export class ResetPasswordPage extends PageObject {
    readonly landmark = 'Choose a new password';
    readonly path = '/auth/reset-password/a-token-nobody-issued';
}
