import type { IdentityUserActivity } from '@/domain-components/modules/identity/modules/user/generated/pages';

export const activityFixture: IdentityUserActivity = {
    breadcrumbs: [
        { label: 'Users', href: '/app/settings/users' },
        { label: 'Activity', href: null },
    ],
    actor_id: 'u1',
    rows: [
        {
            id: 'e1',
            event_key: 'car.created',
            description: 'A car was created',
            principal_kind: 'user',
            principal_id: 'u1',
            performer_kind: 'api_token',
            performer_id: 't1',
            subject_type: 'car',
            subject_id: 'c1',
            at: '2026-01-15 12:00:00',
        },
    ],
};

export const activityEmptyFixture: IdentityUserActivity = { ...activityFixture, rows: [] };
