import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { ActivityPurePage } from '.';
import { activityEmptyFixture, activityFixture } from './ActivityPurePage.fixtures';

const show = (fixture = activityFixture) =>
    render(ActivityPurePage, { props: { ...fixture, componentEnvironment: desktopEnvironment() } });

describe('ActivityPurePage', () => {
    it('is a table of who did what, as principal and performer, with the count at the foot', () => {
        show();
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Activity');
        expect(screen.getByText('A car was created')).toBeTruthy();
        expect(screen.getByText('car.created')).toBeTruthy();
        expect(screen.getByText('api_token for user')).toBeTruthy();
        expect(screen.getByText('1 event')).toBeTruthy();
    });

    it('narrows by search, says so when nothing is left, and has no back button', async () => {
        show();
        await userEvent.type(screen.getByRole('textbox', { name: 'Search activity' }), 'nothing like it');
        await new Promise((resolve) => setTimeout(resolve, 300));
        expect(screen.getByText('No event matches')).toBeTruthy();
        await userEvent.click(screen.getByRole('button', { name: 'Clear all' }));
        expect(screen.getByText('A car was created')).toBeTruthy();
        expect(screen.queryByRole('button', { name: /back/i })).toBeNull();
    });

    it('says when there is nothing', () => {
        show(activityEmptyFixture);
        expect(screen.getByText('Nothing yet')).toBeTruthy();
    });
});
