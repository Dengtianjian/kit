<template>
  <div
    data-part="item"
    class="k-timeline-item"
    :class="[
      position ? `k-timeline-item--${position}` : undefined,
      { 'is-disabled': disabled },
      classNames?.item,
    ]"
    :style="styles?.item"
    role="listitem"
    @click="onClick"
  >
    <span data-part="rail" class="k-timeline-item__rail" :class="classNames?.rail" :style="styles?.rail" aria-hidden="true">
      <span
        data-part="dot"
        class="k-timeline-item__dot"
        :class="[
          typeof color === 'string' && color.startsWith('#') ? undefined : `k-timeline-item__dot--${color}`,
          classNames?.dot,
        ]"
        :style="[typeof color === 'string' && color.startsWith('#') ? { background: color, borderColor: color } : {}, styles?.dot]"
      >
        <slot name="dot">
          <component :is="dot" v-if="dot" />
          <component :is="icon" v-else-if="icon" />
        </slot>
      </span>
    </span>

    <div data-part="content" class="k-timeline-item__content" :class="classNames?.content" :style="styles?.content">
      <div v-if="label || time || $slots.label || $slots.time" data-part="header" class="k-timeline-item__header">
        <span v-if="label || $slots.label" data-part="label" class="k-timeline-item__label" :class="classNames?.label" :style="styles?.label">
          <slot name="label">{{ label }}</slot>
        </span>
        <span v-if="time || $slots.time" data-part="time" class="k-timeline-item__time" :class="classNames?.time" :style="styles?.time">
          <slot name="time">{{ time }}</slot>
        </span>
      </div>
      <div data-part="body" class="k-timeline-item__body" :class="classNames?.body" :style="styles?.body">
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { CSSProperties, Component } from 'vue';

defineOptions({ name: 'KTimelineItem' });

export type KTimelineColor = 'primary' | 'success' | 'warning' | 'error' | 'gray' | string;
export type KTimelinePosition = 'left' | 'right';
type TimelineItemPart = 'item' | 'rail' | 'dot' | 'content' | 'header' | 'label' | 'time' | 'body';

interface KTimelineItemProps {
  label?: string;
  time?: string;
  color?: KTimelineColor;
  icon?: Component;
  dot?: Component;
  position?: KTimelinePosition;
  disabled?: boolean;
  classNames?: Partial<Record<TimelineItemPart, string>>;
  styles?: Partial<Record<TimelineItemPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KTimelineItemProps>(), {
  label: undefined,
  time: undefined,
  color: 'primary',
  icon: undefined,
  dot: undefined,
  position: undefined,
  disabled: false,
});

const emit = defineEmits<{
  click: [event: MouseEvent];
}>();

function onClick(event: MouseEvent) {
  if (props.disabled) return;
  emit('click', event);
}
</script>

<style>
.k-timeline-item {
  --k-timeline-rail-width: 20px;
  --k-timeline-dot-size: 10px;
  --k-timeline-content-gap: 12px;
  --k-timeline-item-gap: 20px;
  --k-timeline-font-size: var(--k-font-size);

  position: relative;
  display: grid;
  grid-template-columns: var(--k-timeline-rail-width) minmax(0, 1fr);
  gap: var(--k-timeline-content-gap);
  align-items: flex-start;
  padding-bottom: var(--k-timeline-item-gap);
  color: var(--k-color-text);
  font-family: var(--k-font-family);
  font-size: var(--k-timeline-font-size);
}
.k-timeline-item:last-child {
  padding-bottom: 0;
}
.k-timeline-item__rail {
  position: relative;
  display: flex;
  justify-content: center;
  align-self: stretch;
  min-height: 100%;
}
.k-timeline-item__rail::after {
  position: absolute;
  top: var(--k-timeline-dot-size);
  bottom: calc(-1 * var(--k-timeline-item-gap));
  left: 50%;
  width: 1px;
  background: var(--k-color-border-secondary);
  content: '';
  transform: translateX(-50%);
}
.k-timeline-item:last-child .k-timeline-item__rail::after {
  display: none;
}
.k-timeline-item__dot {
  position: relative;
  z-index: 1;
  display: inline-flex;
  width: var(--k-timeline-dot-size);
  height: var(--k-timeline-dot-size);
  align-items: center;
  justify-content: center;
  margin-top: 4px;
  border: 2px solid var(--k-timeline-dot-color, var(--k-color-primary));
  border-radius: 50%;
  background: var(--k-timeline-dot-color, var(--k-color-primary));
  color: var(--k-color-white, #fff);
  font-size: 9px;
}
.k-timeline-item__dot--primary { --k-timeline-dot-color: var(--k-color-primary); }
.k-timeline-item__dot--success { --k-timeline-dot-color: var(--k-color-success); }
.k-timeline-item__dot--warning { --k-timeline-dot-color: var(--k-color-warning); }
.k-timeline-item__dot--error { --k-timeline-dot-color: var(--k-color-error); }
.k-timeline-item__dot--gray { --k-timeline-dot-color: var(--k-color-text-quaternary); }
.k-timeline-item__content {
  min-width: 0;
  padding-bottom: 2px;
}
.k-timeline-item__header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 10px;
  margin-bottom: 3px;
}
.k-timeline-item__label {
  color: var(--k-color-text);
  font-weight: 600;
  line-height: 1.45;
}
.k-timeline-item__time {
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
  line-height: 1.45;
}
.k-timeline-item__body {
  color: var(--k-color-text-secondary);
  line-height: 1.6;
}
.k-timeline-item.is-disabled {
  opacity: 0.5;
}
.k-timeline-item--right {
  grid-template-columns: minmax(0, 1fr) var(--k-timeline-rail-width);
}
.k-timeline-item--right .k-timeline-item__rail {
  order: 2;
}
.k-timeline-item--right .k-timeline-item__content {
  order: 1;
  text-align: right;
}
.k-timeline-item--right .k-timeline-item__header {
  justify-content: flex-end;
}
</style>