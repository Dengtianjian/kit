<template>
  <div
    data-part="root"
    class="k-watermark"
    :class="classNames?.root"
    :style="styles?.root"
  >
    <slot />
    <div
      v-if="layerImage"
      data-part="layer"
      class="k-watermark__layer"
      :class="[classNames?.layer, { 'is-fullscreen': fullscreen }]"
      :style="[layerStyle, styles?.layer]"
      aria-hidden="true"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KWatermark' });

export type KWatermarkGap = number | [number, number];
type WatermarkPart = 'root' | 'layer';

interface KWatermarkProps {
  text?: string;
  image?: string;
  gap?: KWatermarkGap;
  rotate?: number;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: number | string;
  color?: string;
  opacity?: number;
  imageWidth?: number;
  zIndex?: number;
  fullscreen?: boolean;
  classNames?: Partial<Record<WatermarkPart, string>>;
  styles?: Partial<Record<WatermarkPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KWatermarkProps>(), {
  text: 'K UI',
  image: undefined,
  gap: () => [120, 120],
  rotate: -22,
  fontSize: 14,
  fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  fontWeight: 500,
  color: 'rgba(0, 0, 0, 0.12)',
  opacity: 1,
  imageWidth: 48,
  zIndex: 9,
  fullscreen: false,
});

const layerImage = ref('');
let renderToken = 0;

const gaps = computed<[number, number]>(() =>
  Array.isArray(props.gap) ? props.gap : [props.gap, props.gap],
);

const layerStyle = computed<CSSProperties>(() => ({
  backgroundImage: `url("${layerImage.value}")`,
  backgroundRepeat: 'repeat',
  backgroundSize: `${gaps.value[0]}px ${gaps.value[1]}px`,
  opacity: props.opacity,
  zIndex: props.zIndex,
  ...(props.styles?.layer ?? {}),
}));

function drawText(ctx: CanvasRenderingContext2D, width: number, height: number, dpr: number) {
  ctx.scale(dpr, dpr);
  ctx.translate(width / 2, height / 2);
  ctx.rotate((Math.max(Math.min(props.rotate, 90), -90) * Math.PI) / 180);
  ctx.font = `${props.fontWeight} ${props.fontSize}px ${props.fontFamily}`;
  ctx.fillStyle = props.color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(props.text, 0, 0);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

async function renderTile() {
  const token = ++renderToken;
  if (typeof document === 'undefined') return;
  const [gapX, gapY] = gaps.value;
  const width = Math.max(gapX, 40);
  const height = Math.max(gapY, 40);
  const canvas = document.createElement('canvas');
  const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  if (props.image) {
    try {
      const image = await loadImage(props.image);
      if (token !== renderToken) return;
      ctx.scale(dpr, dpr);
      const ratio = image.width / image.height || 1;
      const drawWidth = Math.min(props.imageWidth, width);
      const drawHeight = drawWidth / ratio;
      ctx.globalAlpha = 0.35;
      ctx.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
    } catch {
      if (token !== renderToken) return;
      drawText(ctx, width, height, dpr);
    }
  } else {
    drawText(ctx, width, height, dpr);
  }
  layerImage.value = canvas.toDataURL('image/png');
}

watch(
  () => [props.text, props.image, JSON.stringify(props.gap), props.rotate, props.fontSize, props.fontFamily, props.fontWeight, props.color, props.imageWidth],
  renderTile,
);

onMounted(renderTile);
onBeforeUnmount(() => {
  renderToken += 1;
});
</script>

<style>
.k-watermark {
  position: relative;
  min-width: 0;
}
.k-watermark__layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  user-select: none;
}
.k-watermark__layer.is-fullscreen {
  position: fixed;
}
</style>