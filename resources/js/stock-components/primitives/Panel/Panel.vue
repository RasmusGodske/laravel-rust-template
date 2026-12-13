<script setup lang="ts">
/**
 * Canonical Panel primitive — the shared frame for tile-shaped content:
 * surface, radius, shadow, border, padding, plus a corner actions cluster.
 *
 * A "stat tile" and a "chart tile" are the same frame with different bodies,
 * so the frame is the thing that exists. There is no `StatPanel` /
 * `ChartPanel` — those are call sites (`<Panel title="…">{{ value }}</Panel>`).
 *
 * Props-in / slot-out; zero business knowledge. Renders as a `<section>` so it
 * produces a `region` landmark when given an `aria-label` — callers should
 * always provide one on meaningful content areas.
 *
 * Panel reserves right-hand space on the title while `#actions` is present, so
 * a long title truncates instead of running under the icons. That is Panel's
 * job, not the caller's.
 *
 * Panel is NOT clickable and owns no click target. A panel whose content is
 * editable exposes that through a control in `#actions`, not through a
 * whole-surface button — a second trigger doing exactly what the visible
 * control already does is redundant, and it forces the caller into
 * button-inside-button markup.
 *
 * Defaults doctrine: with no `title` and no `#actions`, NO chrome is rendered
 * at all and the body sits alone on the surface.
 *
 * `class` falls through via $attrs so callers can add layout utilities
 * (e.g. `col-span-2`) without breaking encapsulation.
 */
import { computed, useId, useSlots } from 'vue';
import type { HTMLAttributes, PropType } from 'vue';
import { cn } from '@/stock-components/lib/cn';
import {
    panelBase,
    panelPaddingClasses,
    panelClipClass,
    panelActionsClass,
    panelTitleClass,
    panelTitleSpacingClass,
    panelTitleReservedClass,
    type PanelPadding,
} from './panel.styles';

defineOptions({ inheritAttrs: false });

const props = defineProps({
    padding: {
        type: String as PropType<PanelPadding>,
        default: 'default',
    },
    /** Level-1 caption at the top of the body. Optional — a panel may be chrome-less. */
    title: {
        type: String,
        default: undefined,
    },
    /** One short line saying what the panel is for; described by `aria-describedby`. Optional. */
    description: {
        type: String,
        default: undefined,
    },
    class: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
});

const slots = useSlots();
const descriptionId = useId();
const hasActions = computed(() => !!slots.actions);
const hasTitle = computed(() => props.title !== undefined || !!slots.title);
</script>

<template>
    <section
        v-bind="{ ...$attrs }"
        :aria-describedby="description ? descriptionId : undefined"
        :class="cn(panelBase, panelPaddingClasses[padding], padding === 'none' && panelClipClass, props.class)"
    >
        <!-- Corner cluster first in the DOM so it precedes the body in tab order,
             matching its visual position. Absolute: it must overlay an
             edge-to-edge (padding="none") body, not push it down. -->
        <div v-if="hasActions" :class="panelActionsClass">
            <slot name="actions" />
        </div>

        <div v-if="hasTitle" :class="[panelTitleSpacingClass, hasActions ? panelTitleReservedClass : '']">
            <slot name="title">
                <span :class="panelTitleClass">{{ title }}</span>
            </slot>
        </div>

        <p v-if="description" :id="descriptionId" class="mb-2 text-sm text-muted-foreground">{{ description }}</p>

        <slot />
    </section>
</template>
