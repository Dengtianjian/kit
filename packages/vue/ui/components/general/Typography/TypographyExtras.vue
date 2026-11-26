<template>
  <span v-if="copyable || showExpand" class="k-typography-actions" :class="{ 'is-overlay': overlay }">
    <KTooltip v-if="copyable" :content="copied ? tipText : copyText" :disabled="tooltips === false">
      <template #trigger>
        <button
          type="button"
          class="k-typography-action k-typography-copy"
          :class="{ 'is-copied': copied }"
          :aria-label="copied ? tipText : copyText"
          @click="emitCopy"
        >
          <slot v-if="hasCopySlot" name="copy" :copied="copied" :copy="emitCopy" />
          <template v-else>
            <svg v-if="copied" viewBox="0 0 16 16" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
              <path d="M3 8.5 6.5 12 13 4.5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <svg v-else viewBox="0 0 16 16" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
              <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
              <path d="M10.5 5.5v-2a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 3.5V9A1.5 1.5 0 0 0 4 10.5h1.5" stroke-linecap="round" />
            </svg>
          </template>
        </button>
      </template>
    </KTooltip>
    <button
      v-if="showExpand"
      type="button"
      class="k-typography-action k-typography-expand"
      :aria-expanded="expanded"
      :aria-label="expanded ? '收起' : '展开'"
      @click="emitToggle"
    >
      <slot v-if="hasExpandSlot" name="expand" :expanded="expanded" :toggle="emitToggle" />
      <template v-else>
        <span v-if="symbol" class="k-typography-expand__label">{{ symbol }}</span>
        <svg
          viewBox="0 0 16 16"
          width="1em"
          height="1em"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          class="k-typography-expand__icon"
          :class="{ 'is-expanded': expanded }"
          aria-hidden="true"
        >
          <path d="M3.5 6 8 10.5 12.5 6" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </template>
    </button>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import KTooltip from '../../overlay/Tooltip/Tooltip.vue';

defineOptions({ name: 'KTypographyExtras' });

const props = withDefaults(
  defineProps<{
    copyable: boolean;
    copied: boolean;
    tooltips: [string, string] | false;
    showExpand: boolean;
    expanded: boolean;
    symbol: string;
    overlay: boolean;
    hasCopySlot: boolean;
    hasExpandSlot: boolean;
  }>(),
  {
    tooltips: () => ['复制', '已复制'],
    overlay: false,
    hasCopySlot: false,
    hasExpandSlot: false,
  },
);

const emit = defineEmits<{ copy: []; toggle: [] }>();
const emitCopy = () => emit('copy');
const emitToggle = () => emit('toggle');

const copyText = computed(() => (props.tooltips === false ? '复制' : props.tooltips[0]));
const tipText = computed(() => (props.tooltips === false ? '已复制' : props.tooltips[1]));
</script>