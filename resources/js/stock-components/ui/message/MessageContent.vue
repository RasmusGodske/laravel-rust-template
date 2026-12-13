<script lang="ts" setup>
import type { PrimitiveProps } from 'reka-ui';
import type { HTMLAttributes } from 'vue';
import { Primitive } from 'reka-ui';
import { cn } from '@/stock-components/lib/cn';

interface Props extends PrimitiveProps {
    class?: HTMLAttributes['class'];
}
const props = withDefaults(defineProps<Props>(), {
    as: 'div',
});
</script>

<template>
    <Primitive
        data-slot="message-content"
        :as="as"
        :asChild="asChild"
        :class="cn('flex w-full min-w-0 flex-col wrap-break-word gap-2.5 group-data-[align=end]/message:*:data-slot:self-end', props.class)"
    >
        <slot />
    </Primitive>
</template>
