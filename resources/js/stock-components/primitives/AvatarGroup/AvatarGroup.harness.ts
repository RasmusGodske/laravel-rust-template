import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import { h } from 'vue';
import type { AvatarGroupItem, AvatarGroupSize, AvatarGroupSurface } from './AvatarGroup.vue';
import { AvatarGroup } from './index';

/**
 * Test harness for the AvatarGroup primitive — the component-test analogue of
 * a Pest page object. Tests query by role and accessible name, never by class
 * strings.
 */
interface AvatarGroupHarness extends RenderResult {
    /** All rendered `role="img"` tiles — avatars AND the overflow chip (both use role="img"). */
    tiles(): HTMLElement[];
    /** The overflow chip element, distinguished by its `+` text content. */
    chip(): HTMLElement | null;
    /** aria-label of the overflow chip. */
    chipLabel(): string;
    /** Visible text of the overflow chip (e.g. "+3"). */
    chipText(): string;
}

interface AvatarGroupOptions {
    items: AvatarGroupItem[];
    surface?: AvatarGroupSurface;
    size?: AvatarGroupSize;
    max?: number;
}

function avatarGroupApi(utils: RenderResult): AvatarGroupHarness {
    const container = utils.container as HTMLElement;

    const tiles = (): HTMLElement[] => within(container).queryAllByRole('img') as HTMLElement[];

    const chip = (): HTMLElement | null => tiles().find(el => el.textContent?.trim().startsWith('+')) ?? null;

    return {
        ...utils,
        tiles,
        chip,
        chipLabel: () => chip()?.getAttribute('aria-label') ?? '',
        chipText: () => chip()?.textContent?.trim() ?? '',
    };
}

/** Render an AvatarGroup from a plain items array. */
export function renderAvatarGroup(options: AvatarGroupOptions): AvatarGroupHarness {
    const { items, surface, size, max } = options;
    return avatarGroupApi(
        render(AvatarGroup, {
            props: {
                items,
                ...(surface !== undefined && { surface }),
                ...(size !== undefined && { size }),
                ...(max !== undefined && { max }),
            },
        }),
    );
}

/** Render an AvatarGroup with the #avatar slot overriding each avatar's rendering. */
export function renderAvatarGroupWithAvatarSlot(options: AvatarGroupOptions, slotTestId: (item: AvatarGroupItem) => string): AvatarGroupHarness {
    return avatarGroupApi(
        render(AvatarGroup, {
            props: { items: options.items, ...(options.max !== undefined && { max: options.max }) },
            slots: {
                avatar: ({ item }: { item: AvatarGroupItem }) => h('span', { 'data-testid': slotTestId(item) }, 'badge'),
            },
        }),
    );
}

/** Render an AvatarGroup with the #overflow slot overriding the "+N" chip. */
export function renderAvatarGroupWithOverflowSlot(options: AvatarGroupOptions): AvatarGroupHarness {
    return avatarGroupApi(
        render(AvatarGroup, {
            props: { items: options.items, ...(options.max !== undefined && { max: options.max }) },
            slots: {
                overflow: ({ hidden }: { hidden: AvatarGroupItem[] }) => h('span', { 'data-testid': 'custom-overflow' }, `${hidden.length} custom`),
            },
        }),
    );
}
