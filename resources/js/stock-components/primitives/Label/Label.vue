<script setup lang="ts">
// Label — the canonical form label. A styled native <label>; associate it with a
// control by passing `for` (falls through via $attrs onto the <label>). The
// `required` prop renders the asterisk marker (aria-hidden — the requirement is
// conveyed to assistive tech via the control's native required / aria-required,
// not the glyph). Used by FormField, and standalone for checkbox/switch/radio
// rows and inline labels where a full FormField isn't warranted.
import type { HTMLAttributes, PropType } from 'vue';
import { cn } from '@/stock-components/lib/cn';
import { labelBase, labelRequiredMarker } from './label.styles';

defineProps({
    required: {
        type: Boolean,
        default: false,
    },
    class: {
        type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
        default: undefined,
    },
});
</script>

<template>
    <!-- eslint-disable-next-line vuejs-accessibility/label-has-for -- reusable Label primitive: the `for` association is supplied by the consumer (e.g. FormField passes :for), so it can't be verified statically here. -->
    <label :class="cn(labelBase, $props.class)">
        <slot />
        <span v-if="required" :class="labelRequiredMarker" aria-hidden="true"></span>
    </label>
</template>
