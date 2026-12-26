import { render, screen } from '@testing-library/vue';
import { reactive } from 'vue';
import { describe, expect, it, vi } from 'vitest';
import { ComponentEnvironmentKey } from '@/stock-components/lib/componentEnvironment';
import { phoneEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';

const page = reactive<{ props: { errors: Record<string, string> } }>({ props: { errors: {} } });
vi.mock('@inertiajs/vue3', () => ({ router: { visit: vi.fn() }, usePage: () => page }));
vi.mock('@/connected-components/modules/web_shell/modules/mobile/components/MobileLayout.vue', () => ({
    default: { template: '<div><slot /></div>' },
}));

import MobileSignIn from './MobileSignIn.vue';

describe('MobileSignIn (the connected page)', () => {
    it('hands what the server refused at a field to the phone page, so the refusal stands at the password', () => {
        page.props.errors = { password: 'That email and password do not match.' };
        render(MobileSignIn, {
            props: {
                breadcrumbs: [{ label: 'Sign in', href: null }],
                ways: [
                    {
                        key: 'password',
                        group: 'email',
                        order: 10,
                        data: { forgot_password: false },
                        fills_email_field: false,
                    },
                ],
            },
            global: { provide: { [ComponentEnvironmentKey as symbol]: phoneEnvironment() } },
        });
        expect(screen.getByTestId('password-error').textContent).toContain('That email and password do not match.');
    });
});
