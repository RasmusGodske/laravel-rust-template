<script setup lang="ts">
/**
 * Canonical Banner primitive — full-width top-of-page status strip.
 *
 * Renders as a horizontally full-width band above the main content frame.
 * One intent axis controls the surface colour; content and optional CTA
 * come entirely through slots so consumers can pass Inertia <Link>s,
 * formatted text, or buttons without the banner caring about their shape.
 *
 * Props:
 *   - `intent` — neutral | success | warning | destructive | info | brand
 *                (default: warning — the onboarding use-case)
 *   - `class`  — extra classes, falls through to root element
 *
 * Slots:
 *   - default  — the message; inline links (e.g. Inertia <Link>) are supported
 *   - #action  — optional; rendered right-aligned (e.g. "Switch back" button)
 *                When absent nothing is rendered for it.
 *
 * Role defaults to "status" and is overridable via $attrs (e.g. role="alert"
 * for urgent banners). All other attrs fall through to the root element.
 *
 * Class strings live in the framework-neutral `banner.styles.ts`
 * .
 */
import type { HTMLAttributes, PropType } from 'vue';
import { cn } from '@/stock-components/lib/cn';
import { bannerBase, bannerIntentClasses, type BannerIntent } from './banner.styles';

export type { BannerIntent } from './banner.styles';

defineOptions({ inheritAttrs: false });

const props = defineProps({
    intent: {
        type: String as PropType<BannerIntent>,
        default: 'warning',
    },
    class: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
});
</script>

<template>
    <div v-bind="{ role: 'status', ...$attrs }" :class="cn(bannerBase, bannerIntentClasses[intent], props.class)">
        <span class="text-center"><slot /></span>
        <div v-if="$slots.action" class="absolute right-4 flex items-center">
            <slot name="action" />
        </div>
    </div>
</template>
