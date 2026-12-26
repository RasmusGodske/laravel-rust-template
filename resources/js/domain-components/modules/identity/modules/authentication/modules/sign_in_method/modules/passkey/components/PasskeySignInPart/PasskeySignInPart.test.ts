import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { PasskeySignInPart } from '.';

const show = (extra: object = {}) =>
    render(PasskeySignInPart, {
        props: {
            data: {},
            email: '',
            primary: false,
            answerCount: 0,
            componentEnvironment: desktopEnvironment(),
            ...extra,
        },
    });

describe('PasskeySignInPart', () => {
    it('asks for a passkey when pressed', async () => {
        const { emitted } = show();
        await userEvent.click(screen.getByRole('button', { name: 'Sign in with a passkey' }));
        expect(emitted().press).toHaveLength(1);
    });

    it('says at the button that a passkey did not work, and says nothing before', () => {
        const { unmount } = show();
        expect(screen.queryByTestId('passkey-failed')).toBeNull();
        unmount();
        show({ failureMessage: 'That passkey did not work.' });
        expect(screen.getByTestId('passkey-failed').textContent).toBe('That passkey did not work.');
    });
});
