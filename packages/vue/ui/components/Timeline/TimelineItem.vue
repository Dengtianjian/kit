<template>
  <div
    data-part="item"
    class="k-timeline-item"
    :class="[
      position ? `k-timeline-item--${position}` : undefined,
      { 'is-disabled': disabled },
      classNames?.root,
    ]"
    :style="styles?.root"
    role="listitem"
  >
    <div data-part="rail" class="k-timeline-item__rail" :class="classNames?.rail" :style="styles?.rail">
      <span
        data-part="dot"
        class="k-timeline-item__dot"
        :class="[dotColorClass, classNames?.dot]"
        :style="[dotStyle, styles?.dot]"
        aria-hidden="true"
      >
        <slot name="dot">
          <span v-if="icon" class="k-timeline-item__icon"><component :is="icon" /></span>
          <span v-else-if="dot" class="k-timeline-item__icon"><component :is="dot" /></span>
        </slot>
      </span>
    </div>
    <div
      data-part="content"
      class="k-timeline-item__content"
      :class="classNames?.content"
      :style="styles?.content"
    >
      <div
        v-if="label || $slots.label"
        data-part="label"
        class="k-timeline-item__label"
        :class="classNames?.label"
        :style="styles?.label"
      >
        <slot name="label">{{ label }}</slot>
      </div>
      <div
        v-if="time || $slots.time"
        data-part="time"
        class="k-timeline-item__time"
        :class="classNames?.time"
        :style="styles?.time"
      >
        <slot name="time">{{ time }}</slot>
      </div>
      <div class="k-timeline-item__body">
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { CSSProperties, Component } from 'vue';

defineOptions({ name: 'KTimelineItem' });

export type KTimelineColor = 'primary' | 'success' | 'warning' | 'error' | 'gray' | (string & {});
export type KTimelinePosition = 'left' | 'right';
type TimelineItemPart = 'root' | 'rail' | 'dot' | 'content' | 'label' | 'time';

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
  classNames: undefined,
  styles: undefined,
});

const PRESET = new Set(['primary', 'success', 'warning', 'error', 'gray']);
const dotColorClass = computed(() =>
  PRESET.has(props.color) ? `k-timeline-item__dot--${props.color}` : undefined,
);
const dotStyle = computed<CSSProperties | undefined>(() =>
  PRESET.has(props.color) ? undefined : ({ '--k-timeline-dot-color': props.color } as CSSProperties),
);
</script>

<style>
.k-timeline-item {
  position: relative;
  display: grid;
  grid-template-columns: var(--k-timeline-rail-width) 1fr;
  gap: var(--k-timeline-content-gap);
  min-width: 0;
}
.k-timeline-item--right {
  grid-template-columns: 1fr var(--k-timeline-rail-width);
}
.k-timeline-item--right .k-timeline-item__rail {
  order: 2;
}
.k-timeline-item--right .k-timeline-item__content {
  order: 1;
  text-align: right;
}
.k-timeline-item__rail {
  position: relative;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  min-width: var(--k-timeline-rail-width);
}
.k-timeline-item__rail::after {
  content: '';
  position: absolute;
  top: calc(var(--k-timeline-dot-size) + 4px);
  bottom: calc(var(--k-timeline-item-gap) * -1);
  left: 50%;
  width: var(--k-timeline-line-width);
  transform: translateX(-50%);
  background: var(--k-timeline-line-color);
}
.k-timeline-item:last-child .k-timeline-item__rail::after {
  display: none;
}
.k-timeline.is-pending .k-timeline-item:last-child .k-timeline-item__rail::after {
  display: block;
}
.k-timeline-item__dot {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: var(--k-timeline-dot-size);
  height: var(--k-timeline-dot-size);
  margin-top: 3px;
  border-radius: var(--k-border-radius-full);
  background: var(--k-timeline-dot-color);
  box-shadow: 0 0 0 2px var(--k-timeline-dot-ring);
  color: var(--k-color-text-light-solid);
  font-size: calc(var(--k-timeline-dot-size) * 0.66);
  line-height: 1;
}
.k-timeline-item__dot--primary { --k-timeline-dot-color: var(--k-color-primary); }
.k-timeline-item__dot--success { --k-timeline-dot-color: var(--k-color-success); }
.k-timeline-item__dot--warning { --k-timeline-dot-color: var(--k-color-warning); }
.k-timeline-item__dot--error { --k-timeline-dot-color: var(--k-color-error); }
.k-timeline-item__dot--gray { --k-timeline-dot-color: var(--k-color-text-quaternary); }
.k-timeline-item__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.k-timeline-item__content {
  min-width: 0;
  padding-bottom: var(--k-timeline-item-gap);
  color: var(--k-color-text);
  font-size: var(--k-timeline-font-size);
  line-height: var(--k-line-height);
}
.k-timeline-item__label {
  margin-bottom: 2px;
  color: var(--k-color-text);
  font-weight: var(--k-font-weight-strong);
}
.k-timeline-item__time {
  margin-bottom: 2px;
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
  font-variant-numeric: tabular-nums;
}
.k-timeline-item__body {
  color: var(--k-color-text-secondary);
}
.k-timeline-item.is-disabled {
  opacity: 0.45;
}
</style>
