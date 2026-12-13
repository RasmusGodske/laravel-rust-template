import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { SecurityPurePage } from '.';
import { securityFixture, securityNewTokenFixture } from './SecurityPurePage.fixtures';

describe('SecurityPurePage', () => {
    it('lists sessions and tokens, and cannot revoke the current device or a revoked token', () => {
        render(SecurityPurePage, { props: { ...securityFixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.getByText(/this device/)).toBeTruthy();
        expect(screen.getAllByText('Revoke')).toHaveLength(2);
    });

    it('disconnects a connected app', async () => {
        const { emitted } = render(SecurityPurePage, {
            props: { ...securityFixture, componentEnvironment: desktopEnvironment() },
        });
        await userEvent.click(screen.getByText('Disconnect'));
        expect(emitted().revokeMcpApp).toEqual([['m1']]);
    });

    it('shows a new secret once', () => {
        render(SecurityPurePage, { props: { ...securityNewTokenFixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.getByText('tok_example')).toBeTruthy();
    });

    it('asks to revoke and to make a token', async () => {
        const { emitted } = render(SecurityPurePage, {
            props: { ...securityFixture, componentEnvironment: desktopEnvironment() },
        });
        const [sessionRevoke, tokenRevoke] = screen.getAllByText('Revoke');
        await userEvent.click(sessionRevoke!);
        await userEvent.click(tokenRevoke!);
        await userEvent.type(screen.getByLabelText(/Token name/), 'deploy');
        await userEvent.click(screen.getByText('Make a token'));
        expect(emitted().revokeSession).toEqual([['s2']]);
        expect(emitted().revokeToken).toEqual([['t1']]);
        expect(emitted().createToken).toEqual([['deploy', 30]]);
    });
});
