<template>
  <div
    ref="rootRef"
    data-part="root"
    class="k-signature"
    :class="[classNames?.root, { 'is-disabled': disabled }]"
    :style="[rootStyle, styles?.root]"
  >
    <canvas
      ref="canvasRef"
      data-part="canvas"
      class="k-signature__canvas"
      :class="classNames?.canvas"
      :style="styles?.canvas"
      role="img"
      tabindex="0"
      :aria-label="ariaLabel"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
    />
    <span
      v-if="placeholder && isEmpty"
      data-part="placeholder"
      class="k-signature__placeholder"
      :class="classNames?.placeholder"
      :style="styles?.placeholder"
    >{{ placeholder }}</span>
    <div v-if="$slots.footer" data-part="toolbar" class="k-signature__toolbar" :class="classNames?.toolbar" :style="styles?.toolbar">
      <slot name="footer" :clear="clear" :save="save" :isEmpty="isEmpty" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KSignature' });

type SignaturePart = 'root' | 'canvas' | 'placeholder' | 'toolbar';

interface KSignatureProps {
  height?: number;
  penColor?: string;
  lineWidth?: number;
  backgroundColor?: string;
  disabled?: boolean;
  placeholder?: string;
  ariaLabel?: string;
  classNames?: Partial<Record<SignaturePart, string>>;
  styles?: Partial<Record<SignaturePart, CSSProperties>>;
}

const props = withDefaults(defineProps<KSignatureProps>(), {
  height: 180,
  penColor: '#111827',
  lineWidth: 2.5,
  backgroundColor: 'transparent',
  disabled: false,
  placeholder: '请在此签名',
  ariaLabel: '签名画板',
});

const emit = defineEmits<{
  start: [];
  end: [dataUrl: string];
  change: [dataUrl: string];
  clear: [];
}>();

const rootRef = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const isEmpty = ref(true);
const drawing = ref(false);
let context: CanvasRenderingContext2D | null = null;
let lastPoint = { x: 0, y: 0 };
let observer: ResizeObserver | undefined;
let hadInk = false;

const rootStyle = computed<CSSProperties>(() => ({
  height: `${Math.max(props.height, 80)}px`,
  background: props.backgroundColor,
  ...(props.styles?.root ?? {}),
}));

function applyBrush() {
  if (!context) return;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.strokeStyle = props.penColor;
  context.fillStyle = props.penColor;
  context.lineWidth = props.lineWidth;
}

function paintBackground() {
  if (!context || !canvasRef.value) return;
  const rect = canvasRef.value.getBoundingClientRect();
  context.clearRect(0, 0, rect.width, rect.height);
  if (props.backgroundColor && props.backgroundColor !== 'transparent') {
    context.fillStyle = props.backgroundColor;
    context.fillRect(0, 0, rect.width, rect.height);
    applyBrush();
  }
}

function setupCanvas(preserve = false) {
  const canvas = canvasRef.value;
  const root = rootRef.value;
  if (!canvas || !root || typeof window === 'undefined') return;
  const width = Math.max(root.clientWidth, 1);
  const height = Math.max(root.clientHeight, 1);
  const snapshot = preserve && !isEmpty.value ? canvas.toDataURL('image/png') : null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  context = ctx;
  applyBrush();
  if (snapshot) {
    const image = new Image();
    image.onload = () => {
      if (!context) return;
      context.drawImage(image, 0, 0, width, height);
      applyBrush();
    };
    image.src = snapshot;
  } else {
    paintBackground();
  }
}

function pointFromEvent(event: PointerEvent) {
  const rect = canvasRef.value?.getBoundingClientRect();
  return {
    x: event.clientX - (rect?.left ?? 0),
    y: event.clientY - (rect?.top ?? 0),
  };
}

function onPointerDown(event: PointerEvent) {
  if (props.disabled || event.button !== 0 || !context) return;
  event.preventDefault();
  drawing.value = true;
  canvasRef.value?.setPointerCapture?.(event.pointerId);
  lastPoint = pointFromEvent(event);
  context.beginPath();
  context.moveTo(lastPoint.x, lastPoint.y);
  context.lineTo(lastPoint.x + 0.01, lastPoint.y + 0.01);
  context.stroke();
  context.beginPath();
  context.moveTo(lastPoint.x, lastPoint.y);
  isEmpty.value = false;
  hadInk = true;
  emit('start');
}

function onPointerMove(event: PointerEvent) {
  if (!drawing.value || props.disabled || !context) return;
  event.preventDefault();
  const point = pointFromEvent(event);
  context.lineTo(point.x, point.y);
  context.stroke();
  lastPoint = point;
}

function onPointerUp() {
  if (!drawing.value) return;
  drawing.value = false;
  const dataUrl = toDataURL();
  emit('end', dataUrl);
  if (hadInk) emit('change', dataUrl);
}

function clear() {
  paintBackground();
  isEmpty.value = true;
  hadInk = false;
  emit('clear');
}

function toDataURL(type = 'image/png', quality?: number) {
  return canvasRef.value?.toDataURL(type, quality) ?? '';
}

function save() {
  emit('end', toDataURL());
  return toDataURL();
}

function resize() {
  nextTick(() => setupCanvas(true));
}

watch(
  () => [props.penColor, props.lineWidth],
  () => applyBrush(),
);

watch(
  () => [props.height, props.backgroundColor],
  () => resize(),
);

onMounted(() => {
  setupCanvas();
  if (typeof ResizeObserver !== 'undefined' && rootRef.value) {
    observer = new ResizeObserver(() => setupCanvas(true));
    observer.observe(rootRef.value);
  }
});

onBeforeUnmount(() => {
  observer?.disconnect();
});

defineExpose({ clear, toDataURL, save, resize, isEmpty });
</script>

<style>
.k-signature {
  position: relative;
  width: 100%;
  min-height: 80px;
  overflow: hidden;
  border: 1px dashed var(--k-color-border);
  border-radius: var(--k-border-radius);
  background: var(--k-color-bg-container);
  font-family: var(--k-font-family);
}
.k-signature__canvas {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
  cursor: crosshair;
  outline: none;
}
.k-signature__canvas:focus-visible {
  box-shadow: inset 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-signature.is-disabled .k-signature__canvas {
  cursor: not-allowed;
}
.k-signature.is-disabled {
  opacity: 0.55;
}
.k-signature__placeholder {
  position: absolute;
  top: 50%;
  left: 50%;
  color: var(--k-color-text-quaternary);
  font-size: var(--k-font-size-sm);
  pointer-events: none;
  transform: translate(-50%, -50%);
}
.k-signature__toolbar {
  position: absolute;
  right: 10px;
  bottom: 8px;
  display: flex;
  align-items: center;
  gap: 6px;
}
@media (prefers-reduced-motion: reduce) {
  .k-signature__canvas {
    scroll-behavior: auto;
  }
}
</style>