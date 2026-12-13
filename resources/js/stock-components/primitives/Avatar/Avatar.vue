<script setup lang="ts">
/**
 * Canonical Avatar primitive — user photo or derived initials circle.
 *
 * Renders a `size-{n}` circle. When a `src` is provided, renders an `<img>`
 * with a real `alt` (defaults to `name`). When no `src` is provided, derives
 * initials from `name` (or uses an explicit `initials` prop) and renders a
 * span on `bg-muted text-muted-foreground`.
 *
 * Callers that want dynamic per-person colours can pass `:style="avatarColors(name)"`.
 * In the initials case it's applied to BOTH the outer wrapper and the inner
 * painted span (`bg-muted text-muted-foreground`) — the inner copy is what
 * makes the colour actually win, since an inline style on the outer alone
 * would be invisible behind the inner span's opaque background; the outer
 * copy keeps any layout-style properties a caller passes landing where
 * positioning normally lives. The design-system layer stays app-free (no
 * import of `avatarColors`).
 *
 * `class` prop (extra positioning/margin utilities) falls through via `$attrs`.
 */
import type { HTMLAttributes, PropType, StyleValue } from 'vue';
import { computed } from 'vue';
import { cn } from '@/stock-components/lib/cn';
import { avatarBase, avatarSizeClasses, avatarImgClasses, avatarInitialsClasses, deriveInitials, type AvatarSize } from './avatar.styles';

export type { AvatarSize } from './avatar.styles';

defineOptions({ inheritAttrs: false });

const props = defineProps({
    /** Image URL. When set, renders an `<img>` element. */
    src: {
        type: String as PropType<string | null | undefined>,
        default: undefined,
    },
    /** Full display name — used to derive initials and as the default `alt`. */
    name: {
        type: String,
        default: '',
    },
    /**
     * Explicit initials override. When provided, bypasses the `name`-based
     * derivation. Useful when the caller has pre-computed initials.
     */
    initials: {
        type: String as PropType<string | undefined>,
        default: undefined,
    },
    /** Avatar tile size: sm = size-8 | md = size-10 | lg = size-12. */
    size: {
        type: String as PropType<AvatarSize>,
        default: 'md',
    },
    /** Alt text for the img. Defaults to `name` when omitted. */
    alt: {
        type: String as PropType<string | undefined>,
        default: undefined,
    },
    /** Extra classes forwarded to the root element (margins, positioning). */
    class: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
    /**
     * Inline style — e.g. `avatarColors(name)` for dynamic per-person colour.
     * Declared explicitly (rather than left in `$attrs`) so it can be routed
     * to the initials span specifically; see the class doc comment above.
     */
    style: {
        type: [String, Array, Object] as PropType<StyleValue>,
        default: undefined,
    },
});

const resolvedInitials = computed(() => props.initials ?? deriveInitials(props.name));

const resolvedAlt = computed(() => props.alt ?? props.name);
</script>

<template>
    <!-- src provided: render a circular photo -->
    <span v-if="src" v-bind="$attrs" :class="cn(avatarBase, avatarSizeClasses[size], props.class)" :style="props.style">
        <img :src="src" :alt="resolvedAlt" :class="avatarImgClasses" />
    </span>

    <!-- no src: render initials on muted surface. :style is applied to BOTH
         spans: the outer wrapper (so layout/margin-style properties a caller
         passes still land where positioning normally lives) AND the inner
         span (the element actually painting bg-muted/text-muted-foreground —
         an inline style wins over those classes there). Color-only style on
         the outer alone would be invisible: the inner span's opaque bg-muted
         paints over it, which is the bug this duplication fixes. -->
    <span
        v-else
        v-bind="$attrs"
        :class="cn(avatarBase, avatarSizeClasses[size], props.class)"
        :style="props.style"
        :aria-label="resolvedAlt || resolvedInitials"
        role="img"
    >
        <span :class="avatarInitialsClasses" :style="props.style" aria-hidden="true">
            {{ resolvedInitials }}
        </span>
    </span>
</template>
