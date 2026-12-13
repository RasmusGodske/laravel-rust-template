<script setup lang="ts">
import type { WebShellError } from '@/domain-components/modules/web_shell/generated/pages';

defineProps<WebShellError>();
</script>

<template>
    <main class="flex min-h-screen items-center justify-center bg-background text-foreground">
        <p class="text-lg">{{ error.message }} ({{ error.status }})</p>
    </main>
</template>
