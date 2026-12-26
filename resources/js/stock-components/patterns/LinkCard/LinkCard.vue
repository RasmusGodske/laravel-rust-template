<script setup lang="ts">
import { runPageClickHandlers } from '@/stock-components/lib/pageClickHandlers';
import { useDesignSystemLink } from '@/stock-components/lib/link';
/**
 * Canonical LinkCard pattern — a whole-surface navigation tile: a brand icon +
 * title + optional description, where the entire card is a single link.
 * An optional `count` puts a brand Badge in the card's top-right corner (how
 * many things wait behind the link), shown only when it is above zero.
 *
 * Props-in / no slots; zero business knowledge. The caller supplies a Lucide
 * icon component via the `icon` prop, rendered inside a brand-tinted circular
 * "ball" (`bg-primary/10` + `text-primary`) that gives the tile visual weight on
 * a light surface. The card carries a `border-border` edge so it reads as a
 * distinct surface on white. Title is required (`text-body` font-semibold);
 * description is optional (`text-muted-foreground text-sm`).
 */
import type { Component, PropType } from 'vue';
import { Button as SdkButton } from '@ui-sdk/vue/button';
import { Badge } from '@/stock-components/primitives/Badge';

const props = defineProps({
    /** Destination URL. The WHOLE card is this link. */
    href: {
        type: String,
        required: true,
    },
    /**
     * Lucide icon component, e.g. `import { Settings } from 'lucide-vue-next'`.
     * `[Object, Function]` because a component may be an options object OR a
     * functional component (lucide icons are functional) — `Object` alone warns.
     */
    icon: {
        type: [Object, Function] as PropType<Component>,
        required: true,
    },
    /** Required tile headline — text-body font-medium. */
    title: {
        type: String,
        required: true,
    },
    /** Optional supporting text beneath the title. */
    description: {
        type: String,
        default: undefined,
    },
    /**
     * Optional number of things waiting behind the link (e.g. requests to
     * answer). Rendered as a brand Badge in the top-right corner when above
     * zero; zero or absent shows nothing.
     */
    count: {
        type: Number,
        default: undefined,
    },
    /**
     * A compact row (the icon at the start, the title and one line, the count at the end) in place of the tall centred card: for a phone, where two or
     * three tall cards fill the screen. The page passes it from the environment's width.
     */
    compact: {
        type: Boolean,
        default: false,
    },
    onClick: {
        type: [Function, Array] as PropType<((event: MouseEvent) => unknown) | ((event: MouseEvent) => unknown)[]>,
        default: undefined,
    },
});

const LinkComponent = useDesignSystemLink();

const runPageHandlers = (event: MouseEvent): void => runPageClickHandlers(props.onClick, event);
</script>

<template>
    <SdkButton>
        <template #render="{ props: sdkProps }">
            <component
                :is="LinkComponent"
                v-bind="{ ...sdkProps, onClickCapture: runPageHandlers }"
                :href="href"
                :class="
                    compact
                        ? 'group relative flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-start shadow-sm transition-colors hover:border-primary/40 active:bg-muted'
                        : 'group relative flex h-60 flex-col items-center justify-center gap-5 rounded-xl border border-border bg-card p-6 text-center shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-md active:translate-y-0 active:scale-[0.98] active:shadow-sm active:duration-75'
                "
            >
                <span
                    class="flex items-center justify-center rounded-full bg-primary/10 text-primary transition-colors group-hover:bg-primary/15"
                    :class="compact ? 'size-11 shrink-0' : 'size-20'"
                >
                    <component :is="icon" :class="compact ? 'size-5' : 'size-9'" aria-hidden="true" />
                </span>
                <div class="min-w-0 space-y-1" :class="compact ? 'flex-1' : ''">
                    <p class="font-semibold text-body" :class="compact ? 'text-base' : 'text-lg'">{{ title }}</p>
                    <p v-if="description" class="text-sm text-muted-foreground" :class="compact ? 'line-clamp-1' : ''">
                        {{ description }}
                    </p>
                </div>
                <Badge
                    v-if="count !== undefined && count > 0"
                    intent="brand"
                    variant="solid"
                    class="tabular-nums"
                    :class="compact ? 'shrink-0' : 'absolute top-4 end-4'"
                >
                    {{ count }}
                </Badge>
            </component>
        </template>
    </SdkButton>
</template>
