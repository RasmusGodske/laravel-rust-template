import { render, within } from '@testing-library/vue';
import type { RenderResult } from '@testing-library/vue';
import type { AvatarSize } from './Avatar.vue';
import { Avatar } from './index';

/**
 * Test harness for the Avatar primitive — the component-test analogue of a
 * Pest page object. Tests query by role and accessible name, never by class strings.
 */
interface AvatarHarness extends RenderResult {
    /** The root img element (when src is provided). */
    img(): HTMLElement | null;
    /** The root role="img" span (when initials are rendered). */
    initialsEl(): HTMLElement | null;
    /** Alt text of the img (when src is set). */
    imgAlt(): string;
    /** aria-label of the initials span (when no src). */
    initialsLabel(): string;
    /** Text content of the inner initials span. */
    initialsText(): string;
    /**
     * The inner aria-hidden span that paints `bg-muted text-muted-foreground` —
     * the element a caller-supplied `:style` must reach for it to actually be
     * visible (see Avatar.vue's class doc comment). Distinct from `initialsEl()`,
     * which is the outer role="img" wrapper.
     */
    initialsInnerEl(): HTMLElement | null;
}

interface AvatarOptions {
    src?: string;
    name?: string;
    initials?: string;
    size?: AvatarSize;
    alt?: string;
    class?: string;
    style?: Record<string, string>;
}

function avatarApi(utils: RenderResult): AvatarHarness {
    const container = utils.container as HTMLElement;

    // The initials span has role="img" too; distinguish by tag name
    const initialsEl = (): HTMLElement | null => {
        const el = within(container).queryByRole('img') as HTMLElement | null;
        // If it's a real <img>, return null (use img() for that)
        if (el?.tagName === 'IMG') return null;
        return el;
    };

    const initialsInnerEl = (): HTMLElement | null => {
        const wrapper = within(container).queryByRole('img');
        if (!wrapper) return null;
        return wrapper.querySelector('[aria-hidden="true"]') as HTMLElement | null;
    };

    return {
        ...utils,
        img: () => within(container).queryByRole('img') as HTMLElement | null,
        initialsEl,
        initialsInnerEl,
        imgAlt: () => (within(container).queryByRole('img') as HTMLImageElement | null)?.alt ?? '',
        initialsLabel: () => {
            const el = initialsEl();
            return el?.getAttribute('aria-label') ?? '';
        },
        initialsText: () => initialsInnerEl()?.textContent?.trim() ?? '',
    };
}

/** Render an Avatar with photo src. */
export function renderAvatarWithImage(options: AvatarOptions = {}): AvatarHarness {
    const { src = 'data:image/svg+xml,%3Csvg/%3E', name = '', alt, size, class: cls } = options;
    return avatarApi(
        render(Avatar, {
            props: {
                src,
                ...(name && { name }),
                ...(alt !== undefined && { alt }),
                ...(size !== undefined && { size }),
                ...(cls !== undefined && { class: cls }),
            },
        }),
    );
}

/** Render an Avatar with initials fallback (no src). */
export function renderAvatarWithInitials(options: AvatarOptions = {}): AvatarHarness {
    const { name = '', initials, size, alt, class: cls, style } = options;
    return avatarApi(
        render(Avatar, {
            props: {
                name,
                ...(initials !== undefined && { initials }),
                ...(size !== undefined && { size }),
                ...(alt !== undefined && { alt }),
                ...(cls !== undefined && { class: cls }),
                ...(style !== undefined && { style }),
            },
        }),
    );
}
