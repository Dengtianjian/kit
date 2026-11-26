<template>
  <div
    data-part="root"
    class="k-qrcode"
    :class="[`k-qrcode--${level.toLowerCase()}`, classNames?.root]"
    :style="[rootStyle, styles?.root]"
    role="img"
    :aria-label="ariaLabel || `二维码：${value}`"
  >
    <svg
      v-if="matrix"
      data-part="svg"
      class="k-qrcode__svg"
      :class="classNames?.svg"
      :style="styles?.svg"
      :viewBox="`0 0 ${matrix[0].length + margin * 2} ${matrix[0].length + margin * 2}`"
      xmlns="http://www.w3.org/2000/svg"
      shape-rendering="crispEdges"
      role="presentation"
    >
      <rect
        data-part="background"
        class="k-qrcode__background"
        :class="classNames?.background"
        :style="styles?.background"
        :width="matrix[0].length + margin * 2"
        :height="matrix[0].length + margin * 2"
        :fill="lightColor"
      />
      <path
        data-part="modules"
        class="k-qrcode__modules"
        :class="classNames?.modules"
        :style="styles?.modules"
        :d="path"
        :fill="darkColor"
      />
    </svg>
    <div v-else data-part="error" class="k-qrcode__error" :class="classNames?.error" :style="styles?.error">
      <slot name="error">{{ errorText }}</slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { CSSProperties } from 'vue';
import { createQRCode } from '../../../utils/qrcode';

defineOptions({ name: 'KQRCode' });

export type KQRCodeLevel = 'L' | 'M' | 'Q' | 'H';
type QRCodePart = 'root' | 'svg' | 'background' | 'modules' | 'error';

interface KQRCodeProps {
  value: string;
  level?: KQRCodeLevel;
  size?: number;
  margin?: number;
  darkColor?: string;
  lightColor?: string;
  ariaLabel?: string;
  errorText?: string;
  classNames?: Partial<Record<QRCodePart, string>>;
  styles?: Partial<Record<QRCodePart, CSSProperties>>;
}

const props = withDefaults(defineProps<KQRCodeProps>(), {
  level: 'M',
  size: 160,
  margin: 4,
  darkColor: '#111111',
  lightColor: '#ffffff',
  ariaLabel: undefined,
  errorText: '内容过长，无法生成二维码',
});

const matrix = computed(() => {
  try {
    return createQRCode(props.value, props.level);
  } catch {
    return null;
  }
});

const path = computed(() => {
  if (!matrix.value) return '';
  const offset = props.margin;
  const segments: string[] = [];
  matrix.value.forEach((row, y) => {
    row.forEach((dark, x) => {
      if (dark) segments.push(`M${x + offset} ${y + offset}h1v1h-1z`);
    });
  });
  return segments.join('');
});

const rootStyle = computed<CSSProperties>(() => ({
  width: `${Math.max(props.size, 0)}px`,
  height: `${Math.max(props.size, 0)}px`,
  ...(props.styles?.root ?? {}),
}));

defineExpose({ matrix });
</script>

<style>
.k-qrcode {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--k-border-radius-sm);
  font-family: var(--k-font-family);
  line-height: 0;
  vertical-align: middle;
}
.k-qrcode__svg {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: inherit;
}
.k-qrcode__error {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  border: 1px dashed var(--k-color-border);
  border-radius: inherit;
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
  line-height: 1.5;
  text-align: center;
}
</style>