<template>
  <div
    data-part="root"
    class="k-user"
    :class="[
      `k-user--${size === undefined || typeof size === 'number' ? 'custom' : size}`,
      `k-user--${orientation}`,
      { 'is-clickable': clickable, 'is-disabled': disabled },
      classNames?.root,
    ]"
    :style="styles?.root"
    :role="clickable ? 'button' : undefined"
    :tabindex="clickable && !disabled ? 0 : undefined"
    :aria-disabled="disabled || undefined"
    :aria-label="ariaLabel || name"
    @click="onClick"
    @keydown="onKeydown"
  >
    <span
      data-part="avatar"
      class="k-user__avatar"
      :class="classNames?.avatar"
      :style="styles?.avatar"
    >
      <slot name="avatar">
        <KAvatar
          :src="avatar"
          :text="avatarText"
          :size="avatarSize"
          :alt="name"
        />
      </slot>
      <span
        v-if="status"
        data-part="status"
        class="k-user__status"
        :class="[`k-user__status--${status}`, classNames?.status]"
        :style="styles?.status"
        :aria-label="statusLabel"
      />
    </span>

    <span data-part="body" class="k-user__body" :class="classNames?.body" :style="styles?.body">
      <span data-part="name" class="k-user__name" :class="classNames?.name" :style="styles?.name">
        <slot name="name">{{ name }}</slot>
      </span>
      <span
        v-if="description || $slots.description"
        data-part="description"
        class="k-user__description"
        :class="classNames?.description"
        :style="styles?.description"
      >
        <slot name="description">{{ description }}</slot>
      </span>
      <slot />
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { CSSProperties } from 'vue';
import KAvatar from '../Avatar/Avatar.vue';

defineOptions({ name: 'KUser' });

export type KUserSize = 'xs' | 'sm' | 'md' | 'lg' | number;
export type KUserStatus = 'online' | 'offline' | 'busy' | 'away';
export type KUserOrientation = 'horizontal' | 'vertical';
type UserPart = 'root' | 'avatar' | 'status' | 'body' | 'name' | 'description';

interface KUserProps {
  name: string;
  description?: string;
  avatar?: string;
  avatarText?: string;
  size?: KUserSize;
  orientation?: KUserOrientation;
  status?: KUserStatus;
  clickable?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  classNames?: Partial<Record<UserPart, string>>;
  styles?: Partial<Record<UserPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KUserProps>(), {
  description: undefined,
  avatar: undefined,
  avatarText: undefined,
  size: 'md',
  orientation: 'horizontal',
  status: undefined,
  clickable: false,
  disabled: false,
  ariaLabel: undefined,
});

const emit = defineEmits<{
  click: [event: MouseEvent | KeyboardEvent];
}>();

const STATUS_LABELS: Record<KUserStatus, string> = {
  online: '在线',
  offline: '离线',
  busy: '忙碌',
  away: '离开',
};

const avatarSize = computed(() => {
  if (typeof props.size === 'number') return props.size;
  return { xs: 'xs', sm: 'sm', md: 'md', lg: 'lg' }[props.size] as 'xs' | 'sm' | 'md' | 'lg';
});

const statusLabel = computed(() => (props.status ? STATUS_LABELS[props.status] : ''));

function activate(event: MouseEvent | KeyboardEvent) {
  if (!props.clickable || props.disabled) return;
  emit('click', event);
}

function onClick(event: MouseEvent) {
  activate(event);
}

function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  activate(event);
}
</script>

<style>
.k-user {
  --k-user-gap: 10px;
  --k-user-avatar-size: 32px;
  --k-user-name-size: var(--k-font-size);
  --k-user-name-weight: 600;
  --k-user-desc-size: var(--k-font-size-sm);

  display: inline-flex;
  min-width: 0;
  align-items: center;
  gap: var(--k-user-gap);
  color: var(--k-color-text);
  font-family: var(--k-font-family);
  vertical-align: middle;
}
.k-user--xs {
  --k-user-gap: 6px;
  --k-user-avatar-size: 20px;
  --k-user-name-size: var(--k-font-size-sm);
  --k-user-desc-size: 11px;
}
.k-user--sm {
  --k-user-gap: 8px;
  --k-user-avatar-size: 26px;
  --k-user-desc-size: 11px;
}
.k-user--lg {
  --k-user-gap: 12px;
  --k-user-avatar-size: 40px;
  --k-user-name-size: var(--k-font-size-lg);
  --k-user-desc-size: var(--k-font-size);
}
.k-user--vertical {
  flex-direction: column;
  text-align: center;
}
.k-user__avatar {
  position: relative;
  display: inline-flex;
  flex: none;
  width: var(--k-user-avatar-size);
  height: var(--k-user-avatar-size);
}
.k-user__avatar > .k-avatar {
  width: 100%;
  height: 100%;
  font-size: calc(var(--k-user-avatar-size) * 0.42);
}
.k-user__status {
  position: absolute;
  right: -1px;
  bottom: -1px;
  width: 10px;
  height: 10px;
  border: 2px solid var(--k-color-bg-container);
  border-radius: 50%;
  background: var(--k-color-text-quaternary);
}
.k-user__status--online { background: var(--k-color-success); }
.k-user__status--busy { background: var(--k-color-error); }
.k-user__status--away { background: var(--k-color-warning); }
.k-user__body {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 2px;
}
.k-user__name {
  overflow: hidden;
  color: var(--k-color-text);
  font-size: var(--k-user-name-size);
  font-weight: var(--k-user-name-weight);
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.k-user__description {
  overflow: hidden;
  color: var(--k-color-text-secondary);
  font-size: var(--k-user-desc-size);
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.k-user.is-clickable {
  cursor: pointer;
  outline: none;
}
.k-user.is-clickable:hover .k-user__name {
  color: var(--k-color-primary-text);
}
.k-user.is-clickable:focus-visible {
  border-radius: var(--k-border-radius-sm);
  box-shadow: 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-user.is-disabled {
  cursor: not-allowed;
  opacity: 0.5;
}
</style>