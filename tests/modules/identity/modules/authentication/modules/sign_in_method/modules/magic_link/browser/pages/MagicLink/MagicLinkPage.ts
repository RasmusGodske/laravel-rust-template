import { PageObject } from '../../../../../../../../../../../browser/support/PageObject';

/** authentication/MagicLink: the page a sign-in link opens. Opening it does not sign anyone in. */
export class MagicLinkPage extends PageObject {
    readonly landmark = 'Sign in';
    readonly path = '/auth/sign-in/magic-link/a-token-nobody-issued';
}
