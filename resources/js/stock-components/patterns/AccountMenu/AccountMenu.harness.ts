import { render, screen } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { defineComponent, h, ref } from 'vue';
import { LogOut, Settings, ShieldCheck, UserCog } from 'lucide-vue-next';
import { AccountMenu } from './index';
import { MenuItem } from '@/stock-components/primitives/Menu';
import { createComponentEnvironment } from '@/stock-components/testing/componentEnvironment';
import type { AccountMenuStoryArgs } from './AccountMenu.fixtures';

/**
 * Test harness for the AccountMenu pattern. The open menu is teleported by the stock menu, so queries for it go through `screen`; the button is in the container.
 */
interface AccountMenuHarness extends RenderResult {
    /** The button of the account at the foot of the sidebar. */
    button(): HTMLElement;
    /** The open menu, awaited. */
    findMenu(): Promise<HTMLElement>;
    /** The ids of the entries that were chosen, in order. */
    chosen(): string[];
}

const icons = { settings: Settings, security: ShieldCheck, administration: UserCog, 'sign-out': LogOut };

export function renderAccountMenu(
    args: AccountMenuStoryArgs,
    options: { open?: boolean; extra?: string; menuLabel?: string } = {},
): AccountMenuHarness {
    const chosen: string[] = [];
    const open = ref(options.open ?? false);
    const utils = render(
        defineComponent({
            setup() {
                return () =>
                    h(
                        AccountMenu,
                        {
                            componentEnvironment: createComponentEnvironment(),
                            name: args.name,
                            detail: args.detail,
                            menuLabel: options.menuLabel,
                            collapsed: args.collapsed,
                            open: open.value,
                            'onUpdate:open': (value?: boolean) => (open.value = value ?? false),
                            groups: args.groups.map((group) => ({
                                entries: group.entries.map((entry) => ({
                                    id: entry.id,
                                    label: entry.label,
                                    icon: icons[entry.icon],
                                    intent: entry.destructive ? ('destructive' as const) : ('default' as const),
                                })),
                            })),
                            onSelect: (id: string) => chosen.push(id),
                        },
                        {
                            ...(options.extra ? { extra: () => h(MenuItem, null, { default: () => options.extra }) } : {}),
                            ...(args.footer ? { footer: () => args.footer } : {}),
                        },
                    );
            },
        }),
    );
    return {
        ...utils,
        button: () => screen.getByRole('button', { name: 'Account' }),
        findMenu: () => screen.findByRole('menu'),
        chosen: () => chosen,
    };
}
