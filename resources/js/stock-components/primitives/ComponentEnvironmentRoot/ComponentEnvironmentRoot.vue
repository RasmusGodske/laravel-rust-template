<script setup lang="ts">
import type { PropType } from 'vue';
import { computed, provide, reactive, ref } from 'vue';
import { useElementSize } from '@vueuse/core';
import { ComponentEnvironmentKey } from '@/stock-components/lib/componentEnvironment';
import type {
    ComponentEnvironment,
    ComponentEnvironmentFormFactor,
    ComponentEnvironmentInput,
    ComponentEnvironmentLocation,
    ComponentEnvironmentRuntime,
    ComponentEnvironmentSafeAreas,
    ComponentEnvironmentTheme,
} from '@/stock-components/lib/componentEnvironment';
import { cn } from '@/stock-components/lib/cn';
import { directionOf } from '@/stock-components/lib/translate';
import type { Translate } from '@/stock-components/lib/translate';

const props = defineProps({
    input: { type: String as PropType<ComponentEnvironmentInput>, required: true },
    theme: { type: String as PropType<ComponentEnvironmentTheme>, default: 'light' },
    safeAreas: { type: Object as PropType<ComponentEnvironmentSafeAreas>, default: () => ({ top: 0, right: 0, bottom: 0, left: 0 }) },
    reducedMotion: { type: Boolean, default: false },
    /** Left out, it follows the measured width. */
    formFactor: { type: String as PropType<ComponentEnvironmentFormFactor>, default: undefined },
    runtime: { type: String as PropType<ComponentEnvironmentRuntime>, default: 'web' },
    locale: { type: String, required: true },
    /** The app's own text in the locale. */
    translate: { type: Function as PropType<Translate>, required: true },
    /** Left out, it follows the locale (`ar` reads from the right). */
    direction: { type: String as PropType<'ltr' | 'rtl'>, default: undefined },
    timeZone: { type: String, required: true },
    now: { type: Date, required: true },
    location: { type: Object as PropType<ComponentEnvironmentLocation>, required: true },
    /**
     * `around` (the default): the box wraps its contents and seals them, so overlays are held inside it. `layer`: the box
     * is a layer over the whole window beside the contents, which are not sealed (the app's own root: the page keeps
     * scrolling the window, and overlays cover the whole window as they always did).
     */
    placement: { type: String as PropType<'around' | 'layer'>, default: 'around' },
    /** Classes of the viewport box; by default it fills what it is placed in. */
    class: { type: String, default: undefined },
});

/** Below this width the viewport is a phone, below the next a tablet; given `formFactor` wins over both. */
const PHONE_BELOW = 640;
const TABLET_BELOW = 1024;

const viewport = ref<HTMLElement | null>(null);
const { width, height } = useElementSize(viewport);

// One reactive object, so what reads it follows the box, the clock and the settings. The viewport is kept out of the
// deep proxy: an element must stay the element.
const environment: ComponentEnvironment = reactive({
    width: computed(() => width.value),
    height: computed(() => height.value),
    orientation: computed(() => (height.value > width.value ? 'portrait' : 'landscape')),
    input: computed(() => props.input),
    theme: computed(() => props.theme),
    viewport: computed(() => viewport.value) as unknown as HTMLElement | null,
    viewportCoversWindow: computed(() => props.placement === 'layer'),
    safeAreas: computed(() => props.safeAreas),
    reducedMotion: computed(() => props.reducedMotion),
    formFactor: computed(() => props.formFactor ?? (width.value < PHONE_BELOW ? 'phone' : width.value < TABLET_BELOW ? 'tablet' : 'desktop')),
    runtime: computed(() => props.runtime),
    locale: computed(() => props.locale),
    direction: computed(() => props.direction ?? directionOf(props.locale)),
    translate: computed(() => props.translate),
    timeZone: computed(() => props.timeZone),
    now: computed(() => props.now),
    location: computed(() => props.location),
}) as ComponentEnvironment;

provide(ComponentEnvironmentKey, environment);
</script>

<template>
    <!-- Around: the box seals what is in it: its own stacking context, fixed positioning inside it is fixed to it (layout containment), and what overflows is clipped (paint containment). It is also the container the overlays' width classes query. -->
    <div
        v-if="placement === 'around'"
        ref="viewport"
        data-component-environment-viewport
        :dir="environment.direction"
        :lang="environment.locale"
        :data-form-factor="environment.formFactor"
        :class="cn('@container relative isolate size-full [contain:layout_paint]', props.class)"
    >
        <slot :componentEnvironment="environment" />
    </div>
    <!-- Layer: the contents stay as they are; the viewport is a layer over the window that lets presses through to the page except on the overlays inside it. -->
    <template v-else>
        <!-- The contents keep their place; the box sets the language and direction for everything inside it. -->
        <div class="contents" :dir="environment.direction" :lang="environment.locale">
            <slot :componentEnvironment="environment" />
        </div>
        <div
            ref="viewport"
            data-component-environment-viewport
            :dir="environment.direction"
            :lang="environment.locale"
            :data-form-factor="environment.formFactor"
            :class="cn('@container pointer-events-none fixed inset-0 z-viewport-layer', props.class)"
        />
    </template>
</template>
