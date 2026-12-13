import { render, screen } from '@testing-library/vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { ActivityPurePage } from '.';
import { activityEmptyFixture, activityFixture } from './ActivityPurePage.fixtures';

describe('ActivityPurePage', () => {
    it('shows who did what, as principal and performer', () => {
        render(ActivityPurePage, { props: { ...activityFixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.getByText('A car was created')).toBeTruthy();
        expect(screen.getByText(/by api_token for user/)).toBeTruthy();
    });

    it('says when there is nothing', () => {
        render(ActivityPurePage, { props: { ...activityEmptyFixture, componentEnvironment: desktopEnvironment() } });
        expect(screen.getByText('Nothing yet')).toBeTruthy();
    });
});
