<script setup lang="ts">
import { Bot, Inbox, Plug, Settings, Users } from 'lucide-vue-next';
import type { Component } from 'vue';
import { EmptyState } from '@/stock-components/patterns/EmptyState';
import { IndexFrame } from '@/stock-components/patterns/IndexFrame';
import { LinkCard } from '@/stock-components/patterns/LinkCard';
import type { ComponentEnvironment } from '@/stock-components/lib/componentEnvironment';
import type { SettingsIndex } from '../../generated/pages';

import { useTranslate } from '@/domain-components/modules/settings/generated/translations';

const props = defineProps<SettingsIndex & { componentEnvironment: ComponentEnvironment }>();
const t = useTranslate(() => props.componentEnvironment);

/** The icons a card may name, from the stock set's icon library; a name that is not here draws the settings icon. */
const icons: Record<string, Component> = { Users, Bot, Plug, Settings };
const iconOf = (name: string): Component => icons[name] ?? Settings;
</script>

<template>
    <IndexFrame :title="t('settings-index-settings')" :description="t('settings-index-description')">
        <template #icon><Settings class="size-5" /></template>
        <EmptyState
            v-if="cards.length === 0"
            ux-decision="empty-display.nothing-to-make"
            :icon="Inbox"
            :title="t('settings-index-no-cards-title')"
            :description="t('settings-index-no-cards-description')"
        />
        <div v-else class="@container">
            <div class="grid grid-cols-1 gap-6 @2xl:grid-cols-2 @5xl:grid-cols-3">
                <LinkCard
                    v-for="card in cards"
                    :key="card.key"
                    :href="card.href"
                    :icon="iconOf(card.icon)"
                    :title="card.title"
                    :description="card.description"
                    :count="card.count ?? undefined"
                />
            </div>
        </div>
    </IndexFrame>
</template>
