import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { ServiceAccountsPurePage } from '.';
import { serviceAccountsFixture, serviceAccountsNewTokenFixture } from './ServiceAccountsPurePage.fixtures';

describe('ServiceAccountsPurePage', () => {
    it('shows a new token secret once', () => {
        render(ServiceAccountsPurePage, {
            props: { ...serviceAccountsNewTokenFixture, componentEnvironment: desktopEnvironment() },
        });
        expect(screen.getByText('tok_example')).toBeTruthy();
    });

    it('asks to disable, enable, create and make a token', async () => {
        const { emitted } = render(ServiceAccountsPurePage, {
            props: { ...serviceAccountsFixture, componentEnvironment: desktopEnvironment() },
        });
        await userEvent.click(screen.getByText('Disable'));
        await userEvent.click(screen.getByText('Enable'));
        await userEvent.click(screen.getAllByText('Make a token')[0]!);
        await userEvent.type(screen.getByLabelText(/New service account/), 'Reporter');
        await userEvent.click(screen.getByText('Create'));
        expect(emitted().disable).toEqual([['a1']]);
        expect(emitted().enable).toEqual([['a2']]);
        expect(emitted().createToken).toEqual([['a1', 'deploy', 90]]);
        expect(emitted().create).toEqual([['Reporter']]);
    });
});
