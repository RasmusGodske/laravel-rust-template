<script setup lang="ts">
/**
 * Canonical Card primitive — a styled surface container, optionally with a
 * header strip, optionally collapsible.
 *
 * Props-in / slot-out; zero business knowledge. Renders as a `<section>` so
 * it produces a `region` landmark in the accessibility tree when given an
 * `aria-label`. Callers should always provide `aria-label` on meaningful
 * content areas.
 *
 * Defaults doctrine: with no title/header/actions, NO header markup is rendered
 * and the body keeps the exact pre-header structure — existing callers are a
 * visual and structural no-op. `collapsible` defaults to `false` and is
 * likewise a no-op on existing callers.
 *
 * `class` falls through via $attrs so callers can add layout utilities
 * (e.g. `col-span-2`) without breaking encapsulation.
 */
import { computed, useAttrs, useId, useSlots } from 'vue';
import type { HTMLAttributes, PropType } from 'vue';
import { CollapsibleContent, CollapsibleRoot, CollapsibleTrigger } from 'reka-ui';
import { ChevronDown } from 'lucide-vue-next';
import { cn } from '@/stock-components/lib/cn';
import {
    cardBase,
    cardPaddingClasses,
    cardHeaderClass,
    cardHeaderTitleClass,
    cardHeaderActionsClass,
    cardCollapsibleRootClass,
    cardHeaderTriggerWrapperClass,
    cardHeaderTriggerClass,
    cardHeaderRightGroupClass,
    cardHeaderChevronIconClass,
    cardCollapsibleContentClass,
    type CardPadding,
} from './card.styles';

defineOptions({ inheritAttrs: false });

const props = defineProps({
    padding: {
        type: String as PropType<CardPadding>,
        default: 'default',
    },
    title: {
        type: String,
        default: undefined,
    },
    /** One short line saying what the card is for; described by `aria-describedby`. Optional. */
    description: {
        type: String,
        default: undefined,
    },
    /** Makes the header strip a disclosure control. No-op on existing callers. */
    collapsible: {
        type: Boolean,
        default: false,
    },
    /** Uncontrolled initial open state (collapsible only). Use `v-model:open` to control. */
    defaultOpen: {
        type: Boolean,
        default: true,
    },
    class: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
});

const open = defineModel<boolean | undefined>('open', { default: undefined });

// reka's own CollapsibleContent id isn't reactive (it's set the first time
// CollapsibleContent renders, after the trigger's initial render), so the
// trigger's built-in `aria-controls` can read stale/empty on first paint.
// Own a stable id instead and wire it explicitly on both ends below.
const bodyId = useId();
const descriptionId = useId();

const slots = useSlots();
const attrs = useAttrs();
const hasHeader = computed(() => props.title !== undefined || !!slots.header || !!slots['header-actions']);

// The title/#header cluster renders its own visible text, which becomes the
// toggle button's accessible name automatically — only a title-less card
// needs the explicit aria-label fallback.
const hasVisibleTriggerLabel = computed(() => props.title !== undefined || !!slots.header);
const triggerAriaLabel = computed(() => (hasVisibleTriggerLabel.value ? undefined : (attrs['aria-label'] as string | undefined)));

if (import.meta.env.DEV && props.collapsible && !hasVisibleTriggerLabel.value && !attrs['aria-label']) {
    console.warn('[Card] collapsible card has no accessible name for its toggle — pass a `title`, `#header` slot, or `aria-label`.');
}
</script>

<template>
    <CollapsibleRoot
        v-if="collapsible"
        v-bind="{ ...$attrs }"
        v-model:open="open"
        :defaultOpen="defaultOpen"
        :aria-describedby="description ? descriptionId : undefined"
        as="section"
        :class="cn(cardBase, cardCollapsibleRootClass, props.class)"
    >
        <div :class="cardHeaderClass">
            <!-- #header slot or title-less: trigger renders its own content directly. -->
            <CollapsibleTrigger
                v-if="$slots.header || title === undefined"
                :class="cardHeaderTriggerClass"
                :aria-label="triggerAriaLabel"
                :aria-controls="bodyId"
            >
                <slot name="header" />
            </CollapsibleTrigger>
            <!-- title case: APG accordion pattern — the heading WRAPS the toggle button. -->
            <h3 v-else :class="cn(cardHeaderTriggerWrapperClass, cardHeaderTitleClass)">
                <CollapsibleTrigger :class="cardHeaderTriggerClass" :aria-label="triggerAriaLabel" :aria-controls="bodyId">
                    {{ title }}
                </CollapsibleTrigger>
            </h3>
            <div :class="cardHeaderRightGroupClass">
                <div v-if="$slots['header-actions']" :class="cardHeaderActionsClass">
                    <slot name="header-actions" />
                </div>
                <!-- Purely decorative — the title/#header trigger above is the sole toggle. -->
                <ChevronDown aria-hidden="true" :class="cardHeaderChevronIconClass" />
            </div>
        </div>
        <CollapsibleContent asChild>
            <div :id="bodyId" :class="cardCollapsibleContentClass" style="--reka-accordion-content-height: var(--reka-collapsible-content-height)">
                <div :class="cardPaddingClasses[padding]">
                    <p v-if="description" :id="descriptionId" class="mb-3 text-sm text-muted-foreground">{{ description }}</p>
                    <slot />
                </div>
            </div>
        </CollapsibleContent>
    </CollapsibleRoot>
    <section
        v-else
        v-bind="{ ...$attrs }"
        :aria-describedby="description ? descriptionId : undefined"
        :class="cn(cardBase, hasHeader ? 'overflow-hidden' : cardPaddingClasses[padding], props.class)"
    >
        <template v-if="hasHeader">
            <div :class="cardHeaderClass">
                <slot name="header">
                    <h3 :class="cardHeaderTitleClass">{{ title }}</h3>
                </slot>
                <div v-if="$slots['header-actions']" :class="cardHeaderActionsClass">
                    <slot name="header-actions" />
                </div>
            </div>
            <div :class="cardPaddingClasses[padding]">
                <p v-if="description" :id="descriptionId" class="mb-3 text-sm text-muted-foreground">{{ description }}</p>
                <slot />
            </div>
        </template>
        <template v-else>
            <p v-if="description" :id="descriptionId" class="mb-3 text-sm text-muted-foreground">{{ description }}</p>
            <slot />
        </template>
    </section>
</template>
