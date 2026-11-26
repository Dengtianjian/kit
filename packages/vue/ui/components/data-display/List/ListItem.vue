<template>
  <li
    data-part="root"
    class="k-list-item"
    :class="[
      {
        'is-clickable': clickable && !disabled,
        'is-disabled': disabled,
        'is-selected': selected,
      },
      classNames?.root,
    ]"
    :style="styles?.root"
    :role="clickable ? 'button' : undefined"
    :tabindex="clickable && !disabled ? 0 : undefined"
    :aria-disabled="disabled || undefined"
    :aria-pressed="clickable && selected !== undefined ? selected : undefined"
    @click="onClick"
    @keydown="onKeydown"
  >
    <div v-if="$slots.avatar" data-part="avatar" class="k-list-item__avatar" :class="classNames?.avatar" :style="styles?.avatar">
      <slot name="avatar" />
    </div>
    <div data-part="content" class="k-list-item__content" :class="classNames?.content" :style="styles?.content">
      <slot>
        <div v-if="title || $slots.title" data-part="title" class="k-list-item__title" :class="classNames?.title" :style="styles?.title">
          <slot name="title">{{ title }}</slot>
        </div>
        <div v-if="description || $slots.description" data-part="description" class="k-list-item__description" :class="classNames?.description" :style="styles?.description">
          <slot name="description">{{ description }}</slot>
        </div>
      </slot>
    </div>
    <div v-if="extra || $slots.extra" data-part="extra" class="k-list-item__extra" :class="classNames?.extra" :style="styles?.extra" @click.stop>
      <slot name="extra">{{ extra }}</slot>
    </div>
  </li>
</template>

<script setup lang="ts">
import type { CSSProperties, VNodeChild } from 'vue';

defineOptions({ name: 'KListItem' });

type ListItemPart = 'root' | 'avatar' | 'content' | 'title' | 'description' | 'extra';

interface KListItemProps {
  title?: string;
  description?: string;
  extra?: string;
  clickable?: boolean;
  disabled?: boolean;
  selected?: boolean;
  classNames?: Partial<Record<ListItemPart, string>>;
  styles?: Partial<Record<ListItemPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KListItemProps>(), {
  title: undefined,
  description: undefined,
  extra: undefined,
  clickable: false,
  disabled: false,
  selected: undefined,
  classNames: undefined,
  styles: undefined,
});

const emit = defineEmits<{ click: [event: MouseEvent | KeyboardEvent] }>();

function onClick(event: MouseEvent) {
  if (props.disabled) {
    event.stopPropagation();
    return;
  }
  emit('click', event);
}
function onKeydown(event: KeyboardEvent) {
  if (!props.clickable || props.disabled) return;
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  emit('click', event);
}

defineSlots<{
  default?(): VNodeChild;
  avatar?(): VNodeChild;
  title?(): VNodeChild;
  description?(): VNodeChild;
  extra?(): VNodeChild;
}>();
</script>

<style>
.k-list-item {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: var(--k-list-padding-y) var(--k-list-padding-x);
  color: var(--k-color-text);
  background: transparent;
  transition: background-color var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-list-item.is-clickable {
  cursor: pointer;
}
.k-list-item.is-clickable:hover {
  background: var(--k-color-bg-hover);
}
.k-list-item.is-clickable:active {
  background: var(--k-color-fill-secondary);
}
.k-list-item.is-clickable:focus-visible {
  outline: none;
  box-shadow: inset 0 0 0 2px var(--k-color-primary-border);
}
.k-list-item.is-selected {
  background: var(--k-color-primary-bg);
}
.k-list-item.is-disabled {
  color: var(--k-color-text-quaternary);
  cursor: not-allowed;
}
.k-list-item__avatar {
  display: inline-flex;
  flex: none;
  align-items: center;
}
.k-list-item__content {
  flex: 1;
  min-width: 0;
}
.k-list-item__title {
  color: inherit;
  font-size: var(--k-list-font-size);
  font-weight: var(--k-font-weight-heading);
  line-height: 1.5;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.k-list-item__description {
  margin-top: 2px;
  color: var(--k-color-text-secondary);
  font-size: var(--k-font-size-sm);
  line-height: 1.5;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.k-list-item.is-disabled .k-list-item__description {
  color: var(--k-color-text-quaternary);
}
.k-list-item__extra {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 8px;
  color: var(--k-color-text-secondary);
  font-size: var(--k-font-size-sm);
}
@media (prefers-reduced-motion: reduce) {
  .k-list-item {
    transition: none;
  }
}
</style>