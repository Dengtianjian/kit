<template>
  <div
    data-part="root"
    class="k-timeline"
    :class="[
      `k-timeline--${size}`,
      `k-timeline--${mode}`,
      { 'is-reverse': reverse, 'is-pending': Boolean(pending) },
      classNames?.root,
    ]"
    :style="styles?.root"
    role="list"
    :aria-label="ariaLabel"
  >
    <div data-part="list" class="k-timeline__list" :class="classNames?.list" :style="styles?.list">
      <slot>
        <KTimelineItem
          v-for="(item, index) in items"
          :key="item.key ?? index"
          :label="item.label"
          :time="item.time"
          :color="item.color"
          :icon="item.icon"
          :dot="item.dot"
          :position="item.position"
          :disabled="item.disabled"
          :class-names="classNames"
          :styles="styles"
          @click="onItemClick(item, index, $event)"
        >
          <slot name="item" :item="item" :index="index">{{ item.content }}</slot>
        </KTimelineItem>
      </slot>

      <div
        v-if="pending"
        data-part="pending"
        class="k-timeline__pending"
        :class="classNames?.pending"
        :style="styles?.pending"
        role="listitem"
      >
        <span class="k-timeline__pending-rail" aria-hidden="true">
          <span class="k-timeline-item__dot k-timeline-item__dot--gray k-timeline__pending-dot" />
        </span>
        <span data-part="pending-text" class="k-timeline__pending-text" :class="classNames?.pendingText" :style="styles?.pendingText">
          <slot name="pending">{{ typeof pending === 'string' ? pending : '加载中…' }}</slot>
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { CSSProperties, Component } from 'vue';
import KTimelineItem from './TimelineItem.vue';
import type { KTimelineColor, KTimelinePosition } from './TimelineItem.vue';

defineOptions({ name: 'KTimeline' });

export type KTimelineMode = 'left' | 'right' | 'alternate';
export type KTimelineSize = 'sm' | 'md' | 'lg';

export interface KTimelineItemData {
  key?: string | number;
  label?: string;
  time?: string;
  content?: string;
  color?: KTimelineColor;
  icon?: Component;
  dot?: Component;
  position?: KTimelinePosition;
  disabled?: boolean;
  [key: string]: unknown;
}

type TimelinePart = 'root' | 'list' | 'item' | 'rail' | 'dot' | 'content' | 'label' | 'time' | 'body' | 'pending' | 'pendingText';

interface KTimelineProps {
  items?: KTimelineItemData[];
  mode?: KTimelineMode;
  size?: KTimelineSize;
  reverse?: boolean;
  pending?: boolean | string;
  ariaLabel?: string;
  classNames?: Partial<Record<TimelinePart, string>>;
  styles?: Partial<Record<TimelinePart, CSSProperties>>;
}

withDefaults(defineProps<KTimelineProps>(), {
  items: () => [],
  mode: 'left',
  size: 'md',
  reverse: false,
  pending: false,
  ariaLabel: '时间轴',
});

const emit = defineEmits<{
  itemClick: [item: KTimelineItemData, index: number, event: MouseEvent];
}>();

function onItemClick(item: KTimelineItemData, index: number, event: MouseEvent) {
  emit('itemClick', item, index, event);
}
</script>

<style>
.k-timeline {
  --k-timeline-rail-width: 20px;
  --k-timeline-dot-size: 10px;
  --k-timeline-dot-color: var(--k-color-primary);
  --k-timeline-content-gap: 12px;
  --k-timeline-item-gap: 20px;
  --k-timeline-font-size: var(--k-font-size);

  width: 100%;
  min-width: 0;
  color: var(--k-color-text);
  font-family: var(--k-font-family);
  font-size: var(--k-timeline-font-size);
}
.k-timeline--sm {
  --k-timeline-dot-size: 8px;
  --k-timeline-item-gap: 14px;
  --k-timeline-font-size: var(--k-font-size-sm);
}
.k-timeline--lg {
  --k-timeline-dot-size: 12px;
  --k-timeline-item-gap: 26px;
  --k-timeline-font-size: var(--k-font-size-lg);
}
.k-timeline__list {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.k-timeline.is-reverse .k-timeline__list {
  flex-direction: column-reverse;
}
.k-timeline--right .k-timeline__list > .k-timeline-item {
  grid-template-columns: minmax(0, 1fr) var(--k-timeline-rail-width);
}
.k-timeline--right .k-timeline__list > .k-timeline-item .k-timeline-item__rail {
  order: 2;
}
.k-timeline--right .k-timeline__list > .k-timeline-item .k-timeline-item__content {
  order: 1;
  text-align: right;
}
.k-timeline--right .k-timeline__list > .k-timeline-item .k-timeline-item__header {
  justify-content: flex-end;
}
.k-timeline--alternate .k-timeline__list > .k-timeline-item:nth-child(odd) {
  grid-template-columns: var(--k-timeline-rail-width) minmax(0, 1fr);
}
.k-timeline--alternate .k-timeline__list > .k-timeline-item:nth-child(odd) .k-timeline-item__rail { order: 1; }
.k-timeline--alternate .k-timeline__list > .k-timeline-item:nth-child(odd) .k-timeline-item__content { order: 2; text-align: left; }
.k-timeline--alternate .k-timeline__list > .k-timeline-item:nth-child(even) {
  grid-template-columns: minmax(0, 1fr) var(--k-timeline-rail-width);
}
.k-timeline--alternate .k-timeline__list > .k-timeline-item:nth-child(even) .k-timeline-item__rail { order: 2; }
.k-timeline--alternate .k-timeline__list > .k-timeline-item:nth-child(even) .k-timeline-item__content { order: 1; text-align: right; }
.k-timeline__pending {
  display: grid;
  grid-template-columns: var(--k-timeline-rail-width) minmax(0, 1fr);
  gap: var(--k-timeline-content-gap);
  align-items: flex-start;
  color: var(--k-color-text-tertiary);
  font-size: var(--k-timeline-font-size);
}
.k-timeline__pending-rail {
  display: flex;
  justify-content: center;
}
.k-timeline__pending-dot {
  animation: k-timeline-pulse 1.4s var(--k-motion-ease-in-out-cubic) infinite;
}
.k-timeline__pending-text {
  padding-top: 1px;
}
@keyframes k-timeline-pulse {
  0%, 100% { opacity: 0.35; }
  50% { opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .k-timeline__pending-dot { animation: none; }
}
</style>