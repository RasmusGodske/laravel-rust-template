import { afterEach, describe, expect, it, vi } from 'vitest';
import { h as createElement, nextTick } from 'vue';
import { renderEntityFrame, slotText } from './EntityFrame.harness';
import type { EntityFrameTab } from './index';

const h_ = (value: string) => createElement('span', { 'data-testid': `marker-${value}` });

const overview: EntityFrameTab = { value: 'overview', label: 'Overview', href: '/users/1' };
const documents: EntityFrameTab = { value: 'documents', label: 'Documents', href: '/users/1/documents', count: 12 };
const projects: EntityFrameTab = { value: 'projects', label: 'Projects', href: '/users/1/projects', count: 0 };
const teams: EntityFrameTab = { value: 'teams', label: 'Teams', href: '/users/1/teams', count: null };
const history: EntityFrameTab = { value: 'history', label: 'History', href: '/users/1/history' };
const fiveTabs = [overview, documents, projects, teams, history];

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe('EntityFrame header', () => {
    it('renders the title as the page h1', () => {
        const h = renderEntityFrame({ props: { title: 'Ada Lovelace' } });
        expect(h.heading().textContent).toBe('Ada Lovelace');
    });

    it('renders tags in the given order', () => {
        const h = renderEntityFrame({
            props: {
                tags: [
                    { label: 'Active', intent: 'success' },
                    { label: 'Invited', intent: 'info' },
                ],
            },
        });
        const active = h.text('Active') as HTMLElement;
        const invited = h.text('Invited') as HTMLElement;
        expect(h.precedes(active, invited)).toBe(true);
    });

    it('lets the #tags slot replace the tags prop', () => {
        const h = renderEntityFrame({
            props: { tags: [{ label: 'Active', intent: 'success' }] },
            slots: { tags: slotText('span', 'Custom badge') },
        });
        expect(h.text('Custom badge')).not.toBeNull();
        expect(h.text('Active')).toBeNull();
    });

    it('joins meta items with a separator and links the ones with an href', () => {
        const h = renderEntityFrame({
            props: {
                meta: [{ label: 'ada@example.com', href: 'mailto:ada@example.com' }, { label: 'Administrator' }, { label: 'Team Analytical' }],
            },
        });
        expect(h.separatorCount()).toBe(2);
        expect(h.link('ada@example.com')?.getAttribute('href')).toBe('mailto:ada@example.com');
        expect(h.link('Administrator')).toBeNull();
        expect(h.text('Administrator')).not.toBeNull();
    });

    it('renders no meta separator for a single item', () => {
        const h = renderEntityFrame({ props: { meta: [{ label: 'Administrator' }] } });
        expect(h.separatorCount()).toBe(0);
    });

    it('renders the description when given', () => {
        const h = renderEntityFrame({ props: { description: 'Works the EMEA book.' } });
        expect(h.text('Works the EMEA book.')).not.toBeNull();
    });

    it.each([null, ''])('renders no description element for %j', description => {
        const h = renderEntityFrame({ props: { description } });
        // Only the title is on screen: no description text and no "No description" placeholder.
        expect(h.container.textContent?.trim()).toBe('Ada Lovelace');
    });

    it('renders the #avatar slot', () => {
        const h = renderEntityFrame({ slots: { avatar: slotText('span', 'AL') } });
        expect(h.text('AL')).not.toBeNull();
    });

    it('renders the #notice slot after the header and before the body', () => {
        const h = renderEntityFrame({
            props: { tabs: [overview, documents] },
            slots: { notice: slotText('p', 'This user is disabled.'), default: slotText('p', 'Body content') },
        });
        const notice = h.text('This user is disabled.') as HTMLElement;
        expect(h.precedes(h.heading(), notice)).toBe(true);
        expect(h.precedes(notice, h.tabBar() as HTMLElement)).toBe(true);
        expect(h.precedes(h.tabBar() as HTMLElement, h.text('Body content') as HTMLElement)).toBe(true);
    });

    it('renders the default slot as the body', () => {
        const h = renderEntityFrame({ slots: { default: slotText('p', 'Body content') } });
        expect(h.text('Body content')).not.toBeNull();
    });
});

describe('EntityFrame actions', () => {
    it('renders a primary action with an href as a link', () => {
        const h = renderEntityFrame({ props: { primaryAction: { label: 'Edit user', href: '/users/1/edit' } } });
        expect(h.link('Edit user')?.getAttribute('href')).toBe('/users/1/edit');
        expect(h.button('Edit user')).toBeNull();
    });

    it('renders a primary action without an href as a button that calls onClick', async () => {
        const onClick = vi.fn();
        const h = renderEntityFrame({ props: { primaryAction: { label: 'Save', onClick } } });
        expect(h.link('Save')).toBeNull();
        (h.button('Save') as HTMLElement).click();
        await nextTick();
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('disables a button action', () => {
        const h = renderEntityFrame({ props: { primaryAction: { label: 'Save', disabled: true } } });
        expect((h.button('Save') as HTMLButtonElement).disabled).toBe(true);
    });

    it('renders secondary actions before the primary action', () => {
        const h = renderEntityFrame({
            props: {
                primaryAction: { label: 'Edit user', href: '/edit' },
                secondaryActions: [{ label: 'Bulk edit', href: '/bulk' }],
            },
        });
        expect(h.precedes(h.link('Bulk edit') as HTMLElement, h.link('Edit user') as HTMLElement)).toBe(true);
    });

    it('lets the #actions slot replace the primary and secondary buttons but keeps the menu', () => {
        const h = renderEntityFrame({
            props: {
                primaryAction: { label: 'Edit user', href: '/edit' },
                secondaryActions: [{ label: 'Bulk edit', href: '/bulk' }],
                menuItems: [{ label: 'Archive…', onSelect: vi.fn() }],
                menuLabel: 'User actions',
            },
            slots: { actions: () => slotText('button', 'Custom action')() },
        });
        expect(h.button('Custom action')).not.toBeNull();
        expect(h.link('Edit user')).toBeNull();
        expect(h.link('Bulk edit')).toBeNull();
        expect(h.button('User actions')).not.toBeNull();
    });

    it('renders the action menu only when there are items', () => {
        const without = renderEntityFrame({ props: { menuItems: [], menuLabel: 'User actions' } });
        expect(without.button('User actions')).toBeNull();
        without.unmount();

        const withItems = renderEntityFrame({
            props: { menuItems: [{ label: 'Archive…', onSelect: vi.fn() }], menuLabel: 'User actions' },
        });
        expect(withItems.button('User actions')).not.toBeNull();
    });
});

describe('EntityFrame tabs', () => {
    it.each([[[]], [[overview]]])('renders no tab bar for %j', tabs => {
        const h = renderEntityFrame({ props: { tabs } });
        expect(h.tabBar()).toBeNull();
    });

    it('renders every tab as a link to its href', () => {
        const h = renderEntityFrame({ props: { tabs: [overview, documents] } });
        expect(h.tab('Overview')?.getAttribute('href')).toBe('/users/1');
        expect(h.tab('Documents')?.getAttribute('href')).toBe('/users/1/documents');
    });

    it('marks only the active tab as the current one', () => {
        const h = renderEntityFrame({ props: { tabs: [overview, documents], activeTab: 'documents' } });
        expect(h.tab('Documents')?.getAttribute('aria-current')).toBe('true');
        expect(h.tab('Overview')?.hasAttribute('aria-current')).toBe(false);
    });

    it('draws the #tab slot inside each tab link, given that tab', () => {
        const h = renderEntityFrame({
            props: { tabs: [overview, documents] },
            slots: { tab: ({ tab }) => h_(tab.value) },
        });
        expect(h.tab('Overview')?.querySelector('[data-testid="marker-overview"]')).not.toBeNull();
        expect(h.tab('Documents')?.querySelector('[data-testid="marker-documents"]')).not.toBeNull();
    });

    it('shows a count badge for a positive count', () => {
        const h = renderEntityFrame({ props: { tabs: [overview, documents] } });
        expect(h.tab('Documents')?.textContent).toContain('12');
    });

    it.each([
        ['0', projects],
        ['null', teams],
        ['undefined', history],
    ])('shows no badge for a count of %s', (_label, tab) => {
        const h = renderEntityFrame({ props: { tabs: [overview, tab] } });
        expect(h.tab(tab.label)?.textContent?.trim()).toBe(tab.label);
    });
});

describe('EntityFrame body', () => {
    const layout = { available: 600, tabWidth: 100, moreWidth: 60, activeMoreWidth: 150, barHeight: 48 };
    const tabs = [overview, documents];

    it('renders the default slot with flushBody set', () => {
        const h = renderEntityFrame({ props: { tabs, flushBody: true }, slots: { default: slotText('p', 'Body content') } });
        expect(h.text('Body content')).not.toBeNull();
    });

    it('exposes the tab bar height as a CSS variable on the root', async () => {
        const h = renderEntityFrame({ props: { tabs }, layout });
        await h.settled();
        expect(h.frame().style.getPropertyValue('--entity-frame-tabs-height')).toBe('48px');
    });

    it('exposes the visible height under the tab bar as a CSS variable on the root', async () => {
        vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(500);
        const h = renderEntityFrame({ props: { tabs }, layout });
        await h.settled();
        expect(h.frame().style.getPropertyValue('--entity-frame-pane-height')).toBe('452px');
    });

    it('sets the tab bar height to 0px when the frame has no tab bar', async () => {
        const h = renderEntityFrame({ props: { tabs: [overview] }, layout });
        await h.settled();
        expect(h.frame().style.getPropertyValue('--entity-frame-tabs-height')).toBe('0px');
    });
});

describe('EntityFrame tab overflow', () => {
    // Four tabs of 100px: all four need 412px. With the More trigger at 60px,
    // three tabs plus the trigger need 372px.
    const layout = { available: 380, tabWidth: 100, moreWidth: 60, activeMoreWidth: 150 };

    it('shows every tab and no More trigger when they fit', async () => {
        const h = renderEntityFrame({ props: { tabs: fiveTabs.slice(0, 4) }, layout: { ...layout, available: 600 } });
        await h.settled();
        expect(h.shownTabLabels()).toEqual(['Overview', 'Documents12', 'Projects', 'Teams']);
        expect(h.moreTrigger()).toBeNull();
    });

    it('moves the trailing tabs into More when they do not fit', async () => {
        const h = renderEntityFrame({ props: { tabs: fiveTabs.slice(0, 4) }, layout });
        await h.settled();
        expect(h.shownTabLabels()).toEqual(['Overview', 'Documents12', 'Projects']);
        expect(h.moreTrigger()?.textContent).toContain('More');
        expect(await h.openMoreMenu()).toEqual(['Teams']);
    });

    it('lists the count of an overflowed tab in the menu', async () => {
        const h = renderEntityFrame({
            props: { tabs: [overview, projects, teams, { ...history, count: 7 }] },
            layout,
        });
        await h.settled();
        expect(await h.openMoreMenu()).toEqual(['History 7']);
    });

    it('follows the tab link when a More item is selected', async () => {
        const h = renderEntityFrame({ props: { tabs: fiveTabs.slice(0, 4) }, layout });
        await h.settled();
        const followed: string[] = [];
        const onClick = (event: Event) => {
            if (event.target instanceof HTMLAnchorElement) {
                event.preventDefault();
                followed.push(event.target.getAttribute('href') ?? '');
            }
        };
        document.addEventListener('click', onClick, true);
        await h.openMoreMenu();
        await h.selectMoreItem('Teams');
        document.removeEventListener('click', onClick, true);
        expect(followed).toContain('/users/1/teams');
    });

    it('shows the active tab label on the trigger when the active tab is hidden', async () => {
        const h = renderEntityFrame({
            props: { tabs: fiveTabs.slice(0, 4), activeTab: 'teams' },
            layout,
        });
        await h.settled();
        expect(h.moreTrigger()?.textContent).toContain('Teams');
        expect(h.moreTrigger()?.textContent).not.toContain('More');
        expect(h.moreTrigger()?.getAttribute('aria-current')).toBe('true');
    });

    it('does not mark the trigger current while the active tab is visible', async () => {
        const h = renderEntityFrame({ props: { tabs: fiveTabs.slice(0, 4) }, layout });
        await h.settled();
        expect(h.moreTrigger()?.hasAttribute('aria-current')).toBe(false);
    });

    it('recomputes when the bar changes width', async () => {
        const h = renderEntityFrame({ props: { tabs: fiveTabs.slice(0, 4) }, layout });
        await h.settled();
        expect(h.moreTrigger()).not.toBeNull();
        await h.resizeTo(600);
        expect(h.moreTrigger()).toBeNull();
        await h.resizeTo(280);
        expect(h.shownTabLabels()).toEqual(['Overview', 'Documents12']);
    });

    it('always keeps at least one tab in the bar', async () => {
        const h = renderEntityFrame({ props: { tabs: fiveTabs }, layout: { ...layout, available: 20 } });
        await h.settled();
        expect(h.shownTabLabels()).toEqual(['Overview']);
    });
});
