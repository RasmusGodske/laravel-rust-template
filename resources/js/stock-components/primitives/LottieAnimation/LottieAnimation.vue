<script setup lang="ts">
import { ref, onMounted } from 'vue';
import type { PropType } from 'vue';
import lottie from 'lottie-web';
import type { AnimationItem } from 'lottie-web';
import { markRaw } from 'vue';

const props = defineProps({
    animationData: {
        type: Object as PropType<Record<string, unknown>>,
        required: true,
    },
});

const animationContainer = ref<HTMLDivElement>();
let animation: AnimationItem | null = null;

function playAnimation(reverse: boolean) {
    animation?.setDirection(reverse ? -1 : 1);
    animation?.play();
}

function stopAnimation() {
    animation?.stop();
}

function loadAnimation() {
    if (!animationContainer.value) return;

    animation = lottie.loadAnimation({
        container: animationContainer.value,
        renderer: 'svg',
        loop: false,
        autoplay: false,
        animationData: markRaw(props.animationData),
    });
}

onMounted(() => {
    loadAnimation();
});

defineExpose({ playAnimation, stopAnimation });
</script>

<template>
    <!-- Decoration: hover only plays it, nothing here is a control. -->
    <div
        ref="animationContainer"
        role="presentation"
        class="lottie-animation"
        @mouseenter="playAnimation(false)"
        @mouseleave="playAnimation(true)"
    ></div>
</template>
