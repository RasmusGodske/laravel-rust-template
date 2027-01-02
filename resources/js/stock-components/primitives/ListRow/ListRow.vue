<script setup lang="ts">
/**
 * ListRow — one row of a list (invoices, transactions, tasks, settings): a leading
 * tile, a title with a line under it, and a trailing value, the row's whole surface being the
 * target when it links or acts. Rows are `<li>`s; wrap them in a `<ul>`.
 *
 * Pure / isolated: no app context. Links render through the injected design-system link
 * (Inertia's <Link> in the app, a plain <a> elsewhere).
 *
 * Props:
 *   - title      the row's main text (or the #title slot).
 *   - subtitle   the line under it (or the #subtitle slot).
 *   - href       the row navigates; the surface is a link.
 *   - clickable  the row acts; the surface is a button that calls `@click`. Ignored when `href` is set.
 *
 * Slots: #leading (an Avatar, an icon tile), #trailing (the value, a badge), #title, #subtitle,
 * and #actions for a control of the row's own (a checkbox, a menu button): it sits beside the
 * surface, never inside the link or button, so tapping it never follows the row.
 */
import { computed, defineComponent, h, useSlots } from 'vue';
import type { HTMLAttributes, PropType } from 'vue';
import { Button as SdkButton } from '@ui-sdk/vue/button';
import { cn } from '@/stock-components/lib/cn';
import { useDesignSystemLink } from '../../lib/link';
import {
    listRowActions,
    listRowInteractive,
    listRowLeading,
    listRowRoot,
    listRowSubtitle,
    listRowSurface,
    listRowText,
    listRowTitle,
    listRowTrailing,
} from './list-row.styles';

const props = defineProps({
    title: { type: String, default: '' },
    subtitle: { type: String, default: undefined },
    href: { type: String, default: undefined },
    clickable: { type: Boolean, default: false },
    class: { type: [String, Array, Object] as PropType<HTMLAttributes['class']>, default: undefined },
});

const emit = defineEmits<{
    click: [];
}>();

/** A press on the row's surface: a clickable row tells the page. */
function pressRow(): void {
    if (props.href || !props.clickable) return;
    emit('click');
}

const LinkComponent = useDesignSystemLink();

const forwardedSlots = ['leading', 'title', 'subtitle', 'trailing'] as const;
const rowSlots = useSlots();
const has = computed(() => Object.fromEntries(forwardedSlots.map((name) => [name, Boolean(rowSlots[name])])) as Record<(typeof forwardedSlots)[number], boolean>);

// What the surface holds, drawn once for the link, the button and the plain row. It is a component of its own, given the row's slots as its own (below): a change in what a slot shows
// (the level of a grant, a badge) must draw again, and a child that was given no slots and no props would never be asked to.
const RowContent = defineComponent({
    props: {
        title: { type: String, default: '' },
        subtitle: { type: String, default: undefined },
        /** Which of the slots the row was given something for. */
        has: { type: Object as PropType<Record<(typeof forwardedSlots)[number], boolean>>, required: true },
    },
    setup(rowProps, { slots }) {
        return () => [
            rowProps.has.leading ? h('span', { class: listRowLeading }, slots.leading?.()) : null,
            h('span', { class: listRowText }, [
                h('span', { class: listRowTitle }, rowProps.has.title ? slots.title?.() : rowProps.title),
                rowProps.subtitle || rowProps.has.subtitle
                    ? h('span', { class: cn(listRowSubtitle, 'block') }, rowProps.has.subtitle ? slots.subtitle?.() : rowProps.subtitle)
                    : null,
            ]),
            rowProps.has.trailing ? h('span', { class: listRowTrailing }, slots.trailing?.()) : null,
        ];
    },
});

</script>

<template>
    <li data-slot="list-row" :class="cn(listRowRoot, $slots.actions && 'flex items-center', props.class)">
        <SdkButton v-if="href || clickable" :class="cn(listRowSurface, listRowInteractive)" :onClick="pressRow">
            <template #render="{ props: sdkProps }">
                <component :is="href ? LinkComponent : 'button'" v-bind="sdkProps" :href="href" :type="!href ? 'button' : undefined">
                    <RowContent :title="title" :subtitle="subtitle" :has="has">
                        <template v-for="name in forwardedSlots" :key="name" #[name]><slot :name="name" /></template>
                    </RowContent>
                </component>
            </template>
        </SdkButton>
        <div v-else :class="listRowSurface">
            <RowContent :title="title" :subtitle="subtitle" :has="has">
                <template v-for="name in forwardedSlots" :key="name" #[name]><slot :name="name" /></template>
            </RowContent>
        </div>
        <span v-if="$slots.actions" :class="listRowActions"><slot name="actions" /></span>
    </li>
</template>
