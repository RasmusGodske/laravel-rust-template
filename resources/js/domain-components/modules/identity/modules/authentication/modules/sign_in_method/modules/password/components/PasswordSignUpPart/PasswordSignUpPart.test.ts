import userEvent from '@testing-library/user-event';
import { render, screen } from '@testing-library/vue';
import { defineComponent, h, provide, reactive } from 'vue';
import { desktopEnvironment } from '@/domain-components/modules/support/modules/testing/componentEnvironment';
import { describe, expect, it } from 'vitest';
import { signUpFormKey } from '@/domain-components/modules/identity/modules/authentication/modules/sign_in_method/lib/signInPart';
import { PasswordSignUpPart } from '.';

const fields = reactive<Record<string, string>>({});
const Host = defineComponent({
    props: { answerCount: { type: Number, default: 0 } },
    setup(props) {
        provide(signUpFormKey, { fields });
        return () =>
            h(PasswordSignUpPart, {
                data: { min_length: 10 },
                email: '',
                primary: false,
                answerCount: props.answerCount,
                componentEnvironment: desktopEnvironment(),
            });
    },
});

describe('PasswordSignUpPart', () => {
    it('keeps what is typed in the sign-up form under `password`, hidden, and says how long it must be', async () => {
        render(Host);
        const input = screen.getByLabelText('Password') as HTMLInputElement;
        expect(input.type).toBe('password');
        expect(screen.getByText('At least 10 characters.')).toBeTruthy();
        await userEvent.type(input, 'a long secret');
        expect(fields.password).toBe('a long secret');
    });

    it('empties the password when the server answers, so a failed send keeps nothing secret', async () => {
        const { rerender } = render(Host, { props: { answerCount: 0 } });
        await userEvent.type(screen.getByLabelText('Password'), 'a secret nobody should keep');
        await rerender({ answerCount: 1 });
        expect(fields.password).toBe('');
    });
});
