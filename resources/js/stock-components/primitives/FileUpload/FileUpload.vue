<script setup lang="ts">
import { ref, useId } from 'vue';

const props = defineProps({
    /** Which file extensions are taken (lower case, no dot). */
    extensions: {
        type: Array as () => string[],
        default: () => ['jpg', 'jpeg', 'png', 'gif'],
    },
    /** The largest file taken, in megabytes. */
    maxSizeMb: {
        type: Number,
        default: 20,
    },
    label: {
        type: String,
        default: 'Upload file',
    },
});

const emit = defineEmits<{
    /** A file that passed the checks, read as a data URL. */
    change: [payload: { fileName: string; extension: string; dataUrl: string | null }];
}>();

const inputId = useId();
const problem = ref('');

function handleFileChange(event: Event): void {
    problem.value = '';
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;

    const parts = file.name.split('.');
    const extension = (parts.length > 1 ? parts.pop() : '')?.toLowerCase() ?? '';
    const fileName = parts.join('.');
    const sizeMb = Math.round((file.size / 1024 / 1024) * 100) / 100;

    if (!props.extensions.includes(extension)) {
        problem.value = `Only ${props.extensions.join(', ')} files are supported`;
        return;
    }
    if (sizeMb > props.maxSizeMb) {
        problem.value = `File size ${sizeMb}MB is too big. Max ${props.maxSizeMb}MB`;
        return;
    }

    const reader = new FileReader();
    reader.onload = () => emit('change', { fileName, extension, dataUrl: typeof reader.result === 'string' ? reader.result : null });
    reader.readAsDataURL(file);
}
</script>

<template>
    <div>
        <input :id="inputId" type="file" :accept="extensions.map(extension => `.${extension}`).join(',')" class="hidden" @change="handleFileChange" />
        <label
            :for="inputId"
            class="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border border-input bg-card px-4 py-2 text-sm font-medium text-body-strong shadow-xs transition-colors duration-200 hover:border-muted-foreground hover:bg-muted focus:ring-2 focus:ring-ring/50 focus:outline-none"
        >
            <svg aria-hidden="true" class="size-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
            </svg>
            {{ label }}
        </label>
        <span v-if="problem" class="mt-2 block text-sm text-destructive">{{ problem }}</span>
    </div>
</template>
