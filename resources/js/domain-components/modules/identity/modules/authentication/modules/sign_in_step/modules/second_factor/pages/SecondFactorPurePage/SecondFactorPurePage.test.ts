import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { SecondFactorPurePage } from '.';
import {
    secondFactorFixture,
    secondFactorLinkFixture,
    secondFactorSetupFixture,
} from './SecondFactorPurePage.fixtures';

const environment = () => desktopEnvironment();

describe('SecondFactorPurePage', () => {
    it('offers each way the person set up', () => {
        render(SecondFactorPurePage, { props: { ...secondFactorFixture, componentEnvironment: environment() } });
        expect(screen.getByText('Send me a code')).toBeTruthy();
        expect(screen.getByText('Use passkey')).toBeTruthy();
        expect(screen.getAllByText('Verify')).toHaveLength(2);
    });

    it('asks to send a code and to verify one', async () => {
        const { emitted } = render(SecondFactorPurePage, {
            props: { ...secondFactorFixture, componentEnvironment: environment() },
        });
        await userEvent.click(screen.getByText('Send me a code'));
        const [emailCode] = screen.getAllByLabelText(/Code/);
        await userEvent.type(emailCode!, '123456');
        await userEvent.click(screen.getAllByText('Verify')[0]!);
        expect(emitted().send).toEqual([['email_code']]);
        expect(emitted().verify).toEqual([['email_code', '123456']]);
    });

    it('starts the passkey ceremony', async () => {
        const { emitted } = render(SecondFactorPurePage, {
            props: { ...secondFactorFixture, componentEnvironment: environment() },
        });
        await userEvent.click(screen.getByText('Use passkey'));
        expect(emitted().passkey).toHaveLength(1);
    });

    it('confirms an opened link', async () => {
        const { emitted } = render(SecondFactorPurePage, {
            props: { ...secondFactorLinkFixture, componentEnvironment: environment() },
        });
        await userEvent.click(screen.getByText("Confirm it's me"));
        expect(emitted().verify).toEqual([['email_link', 'secret-from-the-link']]);
    });

    it('sets up an authenticator app with the QR and the secret shown as an image and text', async () => {
        const { emitted } = render(SecondFactorPurePage, {
            props: {
                ...secondFactorSetupFixture,
                componentEnvironment: environment(),
                authenticatorSetup: { otpauth_uri: 'otpauth://totp/x', secret: 'ABCDEF', qr_svg: '<svg></svg>' },
            },
        });
        expect(screen.getByText('ABCDEF')).toBeTruthy();
        expect(screen.getByAltText(/QR code/).getAttribute('src')).toContain('data:image/svg+xml');
        await userEvent.type(screen.getByLabelText(/Code from the app/), '654321');
        await userEvent.click(screen.getByText('Finish'));
        expect(emitted().setupConfirm).toEqual([['authenticator_code', '654321']]);
    });

    it('begins set-up for each kind when there is nothing to use', async () => {
        const { emitted } = render(SecondFactorPurePage, {
            props: { ...secondFactorSetupFixture, componentEnvironment: environment() },
        });
        await userEvent.click(screen.getByText('Set up an authenticator app'));
        await userEvent.click(screen.getByText('Email me a code'));
        await userEvent.type(screen.getByLabelText(/Name this passkey/), 'Laptop');
        await userEvent.click(screen.getByText('Create passkey'));
        expect(emitted().setupBegin).toEqual([['authenticator_code'], ['email_code']]);
        expect(emitted().passkeySetup).toEqual([['Laptop']]);
    });

    it('says what went wrong from the problem the connected twin reports, in the language of the environment', () => {
        const english = render(SecondFactorPurePage, {
            props: { ...secondFactorFixture, problem: 'did_not_work', componentEnvironment: environment() },
        });
        expect(english.container.textContent).toContain('That did not work. Try again.');
        const danish = render(SecondFactorPurePage, {
            props: {
                ...secondFactorFixture,
                problem: 'cannot_set_up',
                componentEnvironment: desktopEnvironment({ locale: 'da' }),
            },
        });
        expect(danish.container.textContent).not.toContain('That cannot be set up now.');
        expect(danish.container.textContent?.length).toBeGreaterThan(0);
    });

    it('holds the verify buttons while a request is on its way', async () => {
        const { rerender } = render(SecondFactorPurePage, {
            props: { ...secondFactorFixture, componentEnvironment: environment(), processing: true },
        });
        for (const button of screen.getAllByText('Verify')) {
            expect((button.closest('button') as HTMLButtonElement).disabled).toBe(true);
        }
        await rerender({ processing: false });
        for (const button of screen.getAllByText('Verify')) {
            expect((button.closest('button') as HTMLButtonElement).disabled).toBe(false);
        }
    });

    it('holds the set-up buttons while a request is on its way', () => {
        render(SecondFactorPurePage, {
            props: {
                ...secondFactorSetupFixture,
                componentEnvironment: environment(),
                authenticatorSetup: { otpauth_uri: 'otpauth://totp/x', secret: 'ABCDEF', qr_svg: '<svg></svg>' },
                processing: true,
            },
        });
        for (const name of ['Finish', 'Create passkey']) {
            expect((screen.getByText(name).closest('button') as HTMLButtonElement).disabled).toBe(true);
        }
    });
});
