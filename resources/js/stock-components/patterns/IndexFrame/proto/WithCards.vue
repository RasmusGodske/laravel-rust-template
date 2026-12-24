<script setup lang="ts">
import { Users, Plus } from 'lucide-vue-next';
import { IndexFrame } from '@/stock-components/patterns/IndexFrame';
import { Button } from '@/stock-components/primitives/Button';
import { indexFrameDemoCards, indexFrameDemoWords as words, indexFrameHeader } from '../IndexFrame.fixtures';
</script>

<template>
    <div class="bg-background-app px-9 pt-6">
        <IndexFrame v-bind="indexFrameHeader" :title="words.groups">
            <template #icon><Users class="size-5" /></template>
            <template #actions><Button><Plus class="size-4" />{{ words.newGroup }}</Button></template>
            <div class="grid grid-cols-3 gap-4">
                <div v-for="card in indexFrameDemoCards" :key="card.id" class="rounded-lg border border-border bg-card p-4">
                    <p class="font-medium text-foreground">{{ card.title }}</p>
                    <p class="mt-1 text-sm text-muted-foreground">{{ card.text }}</p>
                </div>
            </div>
        </IndexFrame>
    </div>
</template>
