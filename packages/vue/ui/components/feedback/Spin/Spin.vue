<template>
  <template v-if="hasCustomRender">
    <slot v-if="$slots.render" name="render" v-bind="renderScope" />
    <component v-else :is="renderPropOutlet" />
  </template>
  <div
    v-else
    v-bind="rootAttrs"
    class="k-spin"
    :class="[
      `k-spin--${size}`,
      `k-spin--indicator-${indicatorPlacement}`,
      { 'k-spin--nested': nested, 'k-spin--progress': percentValue !== null, 'is-spinning': visible },
      classNames?.root,
    ]"
    :style="styles?.root"
  >
    <div
      v-if="nested"
      v-bind="nestedAttrs"
      class="k-spin__nested"
      :class="classNames?.nested"
      :style="styles?.nested"
    >
      <slot />
    </div>
    <div
      v-if="visible"
      v-bind="indicatorAttrs"
      class="k-spin__indicator"
      :class="classNames?.indicator"
      :style="styles?.indicator"
    >
      <slot name="indicator">
        <span v-if="percentValue !== null" class="k-spin__progress" :class="{ 'is-complete': percentValue === 100, 'is-empty': percentValue === 0 }">
          <svg viewBox="0 0 16 16">
            <circle class="k-spin__progress-track" cx="8" cy="8" r="6.4" pathLength="100" />
            <circle
              class="k-spin__progress-bar"
              cx="8"
              cy="8"
              r="6.4"
              pathLength="100"
              :stroke-dasharray="100"
              :stroke-dashoffset="100 - percentValue"
            />
          </svg>
          <span class="k-spin__percent">{{ percentValue }}%</span>
        </span>
        <span v-else class="k-spin__dot" aria-hidden="true">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round">
            <circle cx="8" cy="8" r="6.2" stroke-dasharray="26 13" />
          </svg>
        </span>
      </slot>
      <div v-if="tip" data-part="tip" class="k-spin__tip" :class="classNames?.tip" :style="styles?.tip">
        <component :is="KNode" :node="tip" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useSlots, watch } from 'vue';
import type { CSSProperties, VNode, VNodeChild } from 'vue';
import { KNode } from '../../../utils/vnode';
import { useCustomRender } from '../../../composables/useCustomRender';
import type { KRenderFn } from '../../../composables/useCustomRender';

defineOptions({ name: 'KSpin' });

type SpinPart = 'root' | 'indicator' | 'tip' | 'nested';

/** headless scope：#render 插槽 / render prop 闭包参数；绑定包 spread 到自绘节点才继承逻辑 */
export interface KSpinRenderScope {
  /** delay 收敛后的展示态（非原始 spinning prop） */
  spinning: boolean;
  size: 'sm' | 'md' | 'lg';
  tip: string | VNode | undefined;
  /** 归一化后的进度（0-100 取整）；未传 percent 为 null */
  percent: number | null;
  /** 指示器相对文案的方位 */
  indicatorPlacement: 'top' | 'bottom' | 'left' | 'right';
  nested: boolean;
  rootAttrs: Record<string, unknown>;
  nestedAttrs: Record<string, unknown>;
  indicatorAttrs: Record<string, unknown>;
  slots: ReturnType<typeof useSlots>;
}

interface KSpinProps {
  spinning?: boolean;
  size?: 'sm' | 'md' | 'lg';
  tip?: string | VNode;
  /** 进度百分比（0-100）；提供时指示器切换为环形进度 + 百分比文本 */
  percent?: number;
  /** 指示器相对文案的方位（默认 top） */
  indicatorPlacement?: 'top' | 'bottom' | 'left' | 'right';
  /** 延迟展示毫秒（antd delay 同款，防瞬时请求闪烁） */
  delay?: number;
  /** 自定义渲染闭包（#render 插槽优先）；提供时整件视觉输出被替换 */
  render?: KRenderFn<KSpinRenderScope>;
  classNames?: Partial<Record<SpinPart, string>>;
  styles?: Partial<Record<SpinPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KSpinProps>(), {
  spinning: true,
  size: 'md',
  indicatorPlacement: 'top',
});

const slots = useSlots();
const nested = computed(() => Boolean(slots.default));
const indicatorPlacement = computed(() => props.indicatorPlacement ?? 'top');
const percentValue = computed<number | null>(() => {
  const raw = props.percent;
  if (raw == null || !Number.isFinite(raw)) return null;
  return Math.min(100, Math.max(0, Math.round(raw)));
});

const visible = ref(props.spinning);
let timer: ReturnType<typeof setTimeout> | null = null;

watch(
  () => props.spinning,
  (v) => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    if (!v) {
      visible.value = false;
      return;
    }
    if (props.delay && props.delay > 0) {
      timer = setTimeout(() => {
        visible.value = true;
        timer = null;
      }, props.delay);
    } else {
      visible.value = true;
    }
  },
  { immediate: true },
);
onBeforeUnmount(() => {
  if (timer) clearTimeout(timer);
});

/* ---------- headless 绑定包：默认模板与自绘共用 ---------- */
const rootAttrs = { 'data-part': 'root' };
const indicatorAttrs: Record<string, unknown> = { 'data-part': 'indicator', role: 'status', 'aria-live': 'polite' };
const nestedAttrs = computed(() => ({
  'data-part': 'nested',
  inert: visible.value || undefined,
  'aria-busy': visible.value || undefined,
}));

const { renderScope, hasCustomRender, renderPropOutlet } = useCustomRender<KSpinRenderScope>(
  () => props.render,
  () => ({
    spinning: visible.value,
    size: props.size,
    tip: props.tip,
    percent: percentValue.value,
    indicatorPlacement: indicatorPlacement.value,
    nested: nested.value,
    rootAttrs,
    nestedAttrs: nestedAttrs.value,
    indicatorAttrs,
    slots,
  }),
);

defineSlots<{
  default?(): VNodeChild;
  indicator?(): VNodeChild;
  render?(scope: KSpinRenderScope): VNodeChild;
}>();
</script>

<style>
.k-spin {
  --k-spin-dot-size: calc(var(--k-size-step) * 6); /* 24px 基准，尺寸档按阶梯缩放 */
  --k-spin-color: var(--k-color-primary);
  --k-spin-tip-color: var(--k-color-primary);
  --k-spin-indicator-gap: var(--k-size-xs);

  position: relative;
  display: inline-flex;
  font-family: inherit;
}
.k-spin--sm { --k-spin-dot-size: calc(var(--k-size-step) * 4.5); }
.k-spin--lg { --k-spin-dot-size: calc(var(--k-size-step) * 8); }

.k-spin__indicator {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: var(--k-spin-indicator-gap);
  color: var(--k-spin-color);
}
.k-spin--indicator-bottom .k-spin__indicator { flex-direction: column-reverse; }
.k-spin--indicator-left .k-spin__indicator { flex-direction: row; }
.k-spin--indicator-right .k-spin__indicator { flex-direction: row-reverse; }
.k-spin__dot {
  display: inline-flex;
  width: var(--k-spin-dot-size);
  height: var(--k-spin-dot-size);
}
.k-spin__dot svg {
  width: 100%;
  height: 100%;
  animation: k-spin-rotate var(--k-motion-duration-spin) linear infinite;
}
/* 环形进度：尺寸比 spinner 大一档，中心放百分比（path-length=100 便于直接映射 0-100） */
.k-spin__progress {
  position: relative;
  display: inline-flex;
  width: calc(var(--k-spin-dot-size) * 1.75);
  height: calc(var(--k-spin-dot-size) * 1.75);
  color: var(--k-spin-color);
}
.k-spin__progress svg {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}
.k-spin__progress-track,
.k-spin__progress-bar {
  fill: none;
  stroke-width: 1.6;
}
.k-spin__progress-track {
  stroke: var(--k-color-fill-secondary);
}
.k-spin__progress-bar {
  stroke: currentcolor;
  stroke-linecap: round;
  transition: stroke-dashoffset var(--k-motion-duration-mid) var(--k-motion-ease-out-cubic);
}
/* 0% 用平头，避免零长度圆头在起点留下圆点 */
.k-spin__progress.is-empty .k-spin__progress-bar {
  stroke-linecap: butt;
}
/* 100% 时去掉虚线，避免起止点接缝 */
.k-spin__progress.is-complete .k-spin__progress-bar {
  stroke-dasharray: none;
}
.k-spin__percent {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: calc(var(--k-spin-dot-size) * 0.3);
  font-variant-numeric: tabular-nums;
  line-height: 1;
  color: var(--k-spin-color);
}
.k-spin__tip {
  color: var(--k-spin-tip-color);
  font-size: var(--k-font-size);
  line-height: var(--k-line-height);
}

/* 包裹模式：内容压暗禁交互，指示器居中浮层 */
.k-spin--nested {
  display: block;
  width: 100%;
}
.k-spin__nested {
  transition: opacity var(--k-motion-duration-fast) var(--k-motion-ease-in-out-cubic);
}
.k-spin--nested.is-spinning .k-spin__nested {
  opacity: 0.45;
  user-select: none;
  pointer-events: none;
}
.k-spin--nested .k-spin__indicator {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: var(--k-z-index-segment);
}

@keyframes k-spin-rotate {
  to { transform: rotate(360deg); }
}

/* 触屏按压遮罩豁免：纯状态指示件，无交互语义 */
</style>
