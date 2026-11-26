<template>
  <div
    v-if="open"
    data-part="root"
    class="k-notice-bar"
    :class="[`k-notice-bar--${type}`, { 'is-wrapable': wrapable, 'is-link': mode === 'link' }, classNames?.root]"
    :style="styles?.root"
    role="status"
    @click="onClick"
  >
    <span v-if="showIcon" data-part="icon" class="k-notice-bar__icon" :class="classNames?.icon" :style="styles?.icon" aria-hidden="true">
      <slot name="icon">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M4 9v6h4l5 4V5L8 9z" />
          <path d="M16 8a5 5 0 0 1 0 8" />
        </svg>
      </slot>
    </span>

    <div data-part="content" class="k-notice-bar__content" :class="classNames?.content" :style="styles?.content">
      <div v-if="wrapable" class="k-notice-bar__text">
        <slot>{{ text }}</slot>
      </div>
      <KMarquee v-else :text="text" :duration="duration" :aria-label="ariaLabel" :gradient="false">
        <slot>{{ text }}</slot>
      </KMarquee>
    </div>

    <slot name="right">
      <button
        v-if="mode === 'close'"
        data-part="close"
        type="button"
        class="k-notice-bar__close"
        :class="classNames?.close"
        :style="styles?.close"
        aria-label="关闭通知"
        @click.stop="close"
      >
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      </button>
      <span v-else-if="mode === 'link'" data-part="link" class="k-notice-bar__link" :class="classNames?.link" :style="styles?.link" aria-hidden="true">
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5L10.5 8 6 12.5" /></svg>
      </span>
    </slot>
  </div>
</template>

<script setup lang="ts">
import type { CSSProperties } from 'vue';
import KMarquee from '../../other/Marquee/Marquee.vue';

defineOptions({ name: 'KNoticeBar' });

export type KNoticeBarType = 'default' | 'info' | 'success' | 'warning' | 'error';
export type KNoticeBarMode = 'none' | 'close' | 'link';
type NoticeBarPart = 'root' | 'icon' | 'content' | 'close' | 'link';

interface KNoticeBarProps {
  text?: string;
  type?: KNoticeBarType;
  mode?: KNoticeBarMode;
  showIcon?: boolean;
  wrapable?: boolean;
  duration?: number;
  ariaLabel?: string;
  classNames?: Partial<Record<NoticeBarPart, string>>;
  styles?: Partial<Record<NoticeBarPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KNoticeBarProps>(), {
  text: '',
  type: 'default',
  mode: 'none',
  showIcon: true,
  wrapable: false,
  duration: 14,
  ariaLabel: '通知',
});

const open = defineModel<boolean>('open', { default: true });
const emit = defineEmits<{
  click: [event: MouseEvent];
  close: [];
}>();

function close() {
  open.value = false;
  emit('close');
}

function onClick(event: MouseEvent) {
  if (props.mode === 'link') emit('click', event);
}
</script>

<style>
.k-notice-bar {
  --k-notice-bg: var(--k-color-fill-secondary);
  --k-notice-color: var(--k-color-text-secondary);
  --k-notice-accent: var(--k-color-warning);

  display: flex;
  min-height: 36px;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: var(--k-border-radius);
  background: var(--k-notice-bg);
  color: var(--k-notice-color);
  font-family: var(--k-font-family);
  font-size: var(--k-font-size-sm);
  line-height: 1.5;
}
.k-notice-bar--info {
  --k-notice-bg: var(--k-color-primary-bg);
  --k-notice-color: var(--k-color-primary-text);
  --k-notice-accent: var(--k-color-primary);
}
.k-notice-bar--success {
  --k-notice-bg: var(--k-color-success-bg);
  --k-notice-color: var(--k-color-success-text);
  --k-notice-accent: var(--k-color-success);
}
.k-notice-bar--warning {
  --k-notice-bg: var(--k-color-warning-bg);
  --k-notice-color: var(--k-color-warning-text);
  --k-notice-accent: var(--k-color-warning);
}
.k-notice-bar--error {
  --k-notice-bg: var(--k-color-error-bg);
  --k-notice-color: var(--k-color-error-text);
  --k-notice-accent: var(--k-color-error);
}
.k-notice-bar__icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  color: var(--k-notice-accent);
}
.k-notice-bar__content {
  min-width: 0;
  flex: 1;
}
.k-notice-bar__text {
  white-space: normal;
  word-break: break-word;
}
.k-notice-bar__close,
.k-notice-bar__link {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  color: currentColor;
  opacity: 0.72;
}
.k-notice-bar__close {
  width: 22px;
  height: 22px;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
}
.k-notice-bar.is-link {
  cursor: pointer;
}
.k-notice-bar.is-link:hover {
  filter: brightness(1.03);
}
.k-notice-bar.is-wrapable {
  align-items: flex-start;
}
</style>