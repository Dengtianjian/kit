<template>
  <div
    data-part="root"
    class="k-input-tags"
    :class="[
      `k-input-tags--${size}`,
      `k-input-tags--${resolvedVariant}`,
      {
        'is-focused': focused,
        'is-disabled': disabled,
        'is-readonly': readonly,
        [`is-${status}`]: status,
      },
      classNames?.root,
    ]"
    :style="styles?.root"
    @mousedown="focusInput"
  >
    <span v-if="$slots.prefix || prefix" data-part="prefix" class="k-input-tags__prefix" :class="classNames?.prefix" :style="styles?.prefix">
      <slot name="prefix">{{ prefix }}</slot>
    </span>
    <div data-part="tags" class="k-input-tags__tags" :class="classNames?.tags" :style="styles?.tags">
      <span
        v-for="(tag, index) in value"
        :key="`${tag}-${index}`"
        data-part="tag"
        class="k-input-tags__tag"
        :class="classNames?.tag"
        :style="styles?.tag"
      >
        <span data-part="tag-text" class="k-input-tags__tag-text" :class="classNames?.tagText" :style="styles?.tagText">{{ tag }}</span>
        <button
          v-if="!disabled && !readonly"
          type="button"
          data-part="close"
          class="k-input-tags__close"
          :class="classNames?.close"
          :style="styles?.close"
          :aria-label="`移除 ${tag}`"
          @mousedown.prevent.stop
          @click.stop="removeAt(index)"
        >
          <svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" /></svg>
        </button>
      </span>
      <input
        ref="inputEl"
        data-part="input"
        class="k-input-tags__input"
        :class="classNames?.input"
        :style="styles?.input"
        type="text"
        :value="draft"
        :placeholder="value.length ? undefined : placeholder"
        :disabled="disabled"
        :readonly="readonly"
        :aria-label="ariaLabel"
        :aria-invalid="status === 'error' || undefined"
        @input="onInput"
        @keydown="onKeydown"
        @paste="onPaste"
        @compositionstart="composing = true"
        @compositionend="composing = false"
        @focus="focused = true"
        @blur="onBlur"
      />
    </div>
    <button
      v-if="clearable && (value.length || draft) && !disabled && !readonly"
      type="button"
      data-part="clear"
      class="k-input-tags__clear"
      :class="classNames?.clear"
      :style="styles?.clear"
      aria-label="清空"
      @mousedown.prevent.stop
      @click.stop="clearAll"
    >
      <svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" /></svg>
    </button>
    <span v-if="$slots.suffix || suffix" data-part="suffix" class="k-input-tags__suffix" :class="classNames?.suffix" :style="styles?.suffix">
      <slot name="suffix">{{ suffix }}</slot>
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, inject } from 'vue';
import type { CSSProperties, VNodeChild } from 'vue';
import { FORM_KEY } from '../Form/context';
import type { KFormVariant } from '../Form/context';

defineOptions({ name: 'KInputTags' });

export type KInputTagsStatus = 'error' | 'warning';
export type KInputTagsPart = 'root' | 'prefix' | 'tags' | 'tag' | 'tagText' | 'close' | 'input' | 'clear' | 'suffix';

interface KInputTagsProps {
  placeholder?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: KFormVariant;
  disabled?: boolean;
  readonly?: boolean;
  max?: number;
  maxLength?: number;
  allowDuplicates?: boolean;
  clearable?: boolean;
  status?: KInputTagsStatus;
  prefix?: string;
  suffix?: string;
  ariaLabel?: string;
  /** 自定义校验；返回 false 或错误文案时不添加 */
  validate?: (value: string) => boolean | string;
  classNames?: Partial<Record<KInputTagsPart, string>>;
  styles?: Partial<Record<KInputTagsPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KInputTagsProps>(), {
  placeholder: '输入后回车添加',
  size: 'md',
  disabled: false,
  readonly: false,
  max: undefined,
  maxLength: undefined,
  allowDuplicates: false,
  clearable: true,
  status: undefined,
  prefix: undefined,
  suffix: undefined,
  ariaLabel: '标签输入',
  validate: undefined,
  classNames: undefined,
  styles: undefined,
});

const form = inject(FORM_KEY, null);
const resolvedVariant = computed<KFormVariant>(() => props.variant ?? form?.variant.value ?? 'outlined');

const value = defineModel<string[]>({ default: () => [] });
const emit = defineEmits<{
  add: [value: string, tags: string[]];
  remove: [value: string, index: number, tags: string[]];
  change: [tags: string[]];
  invalid: [value: string, reason: string];
}>();

const inputEl = ref<HTMLInputElement | null>(null);
const draft = ref('');
const focused = ref(false);
const composing = ref(false);
const delimiters = new Set([',', '，']);

const reachedMax = computed(() => props.max != null && value.value.length >= props.max);

function focusInput() {
  if (props.disabled || props.readonly) return;
  inputEl.value?.focus();
}

function commit(raw = draft.value): boolean {
  const tag = raw.trim();
  if (!tag) return false;
  if (props.maxLength && tag.length > props.maxLength) {
    emit('invalid', tag, 'max-length');
    return false;
  }
  if (reachedMax.value) {
    emit('invalid', tag, 'max-count');
    return false;
  }
  if (!props.allowDuplicates && value.value.includes(tag)) {
    emit('invalid', tag, 'duplicate');
    draft.value = '';
    return false;
  }
  if (props.validate) {
    const result = props.validate(tag);
    if (result !== true) {
      emit('invalid', tag, typeof result === 'string' ? result : 'validate');
      return false;
    }
  }
  const next = [...value.value, tag];
  value.value = next;
  draft.value = '';
  emit('add', tag, next);
  emit('change', next);
  return true;
}

function removeAt(index: number) {
  if (props.disabled || props.readonly) return;
  const tag = value.value[index];
  const next = value.value.filter((_, itemIndex) => itemIndex !== index);
  value.value = next;
  emit('remove', tag, index, next);
  emit('change', next);
}

function clearAll() {
  value.value = [];
  draft.value = '';
  emit('change', []);
  focusInput();
}

function onInput(event: Event) {
  draft.value = (event.target as HTMLInputElement).value;
}

function onKeydown(event: KeyboardEvent) {
  if (composing.value) return;
  if (event.key === 'Enter' || delimiters.has(event.key)) {
    event.preventDefault();
    commit();
    return;
  }
  if (event.key === 'Backspace' && !draft.value && value.value.length) {
    event.preventDefault();
    removeAt(value.value.length - 1);
  }
}

function onPaste(event: ClipboardEvent) {
  const text = event.clipboardData?.getData('text') ?? '';
  if (![...delimiters].some(delimiter => text.includes(delimiter))) return;
  event.preventDefault();
  const parts = text.split(/[,，]/).map(part => part.trim()).filter(Boolean);
  for (const part of parts) commit(part);
}

function onBlur() {
  focused.value = false;
  if (draft.value.trim()) commit();
}

defineSlots<{
  prefix?(): VNodeChild;
  suffix?(): VNodeChild;
}>();
</script>

<style>
.k-input-tags {
  --k-input-tags-height: var(--k-control-height);
  --k-input-tags-padding: 3px 6px;
  --k-input-tags-font-size: var(--k-font-size);
  --k-input-tags-tag-height: 26px;

  display: inline-flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-height: var(--k-input-tags-height);
  padding: var(--k-input-tags-padding);
  border: 1px solid var(--k-color-border);
  border-radius: var(--k-border-radius);
  background: var(--k-color-bg-container);
  color: var(--k-color-text);
  font-size: var(--k-input-tags-font-size);
  cursor: text;
  transition: border-color var(--k-motion-duration-fast) var(--k-motion-ease-out), box-shadow var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-input-tags--sm {
  --k-input-tags-font-size: var(--k-font-size-sm);
  --k-input-tags-tag-height: 22px;
  --k-input-tags-padding: 2px 4px;
}
.k-input-tags--lg {
  --k-input-tags-font-size: var(--k-font-size-lg);
  --k-input-tags-tag-height: 30px;
  --k-input-tags-padding: 4px 8px;
}
.k-input-tags:hover:not(.is-disabled) {
  border-color: var(--k-color-primary-border-hover);
}
.k-input-tags.is-focused {
  border-color: var(--k-color-primary);
  box-shadow: var(--k-control-outline);
}
.k-input-tags.is-error {
  border-color: var(--k-color-error);
}
.k-input-tags.is-warning {
  border-color: var(--k-color-warning);
}
.k-input-tags--filled {
  background: var(--k-color-fill-tertiary);
  border-color: transparent;
}
.k-input-tags--borderless {
  background: transparent;
  border-color: transparent;
}
.k-input-tags--underlined {
  background: transparent;
  border-width: 0 0 1px;
  border-radius: 0;
}
.k-input-tags--filled:hover:not(.is-disabled),
.k-input-tags--borderless:hover:not(.is-disabled) {
  border-color: transparent;
}
.k-input-tags--filled.is-focused,
.k-input-tags--borderless.is-focused {
  border-color: transparent;
  box-shadow: none;
}
.k-input-tags--underlined.is-focused {
  box-shadow: none;
}
.k-input-tags.is-disabled,
.k-input-tags.is-readonly {
  background: var(--k-color-fill-secondary);
  cursor: not-allowed;
}
.k-input-tags__prefix,
.k-input-tags__suffix {
  display: inline-flex;
  align-items: center;
  flex: none;
  color: var(--k-color-text-tertiary);
}
.k-input-tags__tags {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  min-width: 0;
}
.k-input-tags__tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
  height: var(--k-input-tags-tag-height);
  padding: 0 6px 0 8px;
  border-radius: var(--k-border-radius-sm);
  background: var(--k-color-fill-tertiary);
  color: var(--k-color-text);
  font-size: var(--k-font-size-sm);
  line-height: 1;
}
.k-input-tags__tag-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.k-input-tags__close,
.k-input-tags__clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--k-color-text-tertiary);
  cursor: pointer;
}
.k-input-tags__close {
  width: 16px;
  height: 16px;
  border-radius: var(--k-border-radius-xs);
}
.k-input-tags__close:hover,
.k-input-tags__clear:hover {
  color: var(--k-color-text);
}
.k-input-tags__clear {
  width: 18px;
  height: 18px;
}
.k-input-tags__input {
  flex: 1;
  min-width: 80px;
  height: calc(var(--k-input-tags-tag-height) - 2px);
  padding: 0 2px;
  border: 0;
  outline: none;
  background: transparent;
  color: inherit;
  font: inherit;
}
.k-input-tags__input::placeholder {
  color: var(--k-color-text-quaternary);
}
.k-input-tags.is-disabled .k-input-tags__input {
  cursor: not-allowed;
}
@media (prefers-reduced-motion: reduce) {
  .k-input-tags {
    transition: none;
  }
}
</style>