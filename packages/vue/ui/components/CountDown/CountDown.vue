<template>
  <span
    data-part="root"
    class="k-count-down"
    :class="classNames?.root"
    :style="styles?.root"
    role="timer"
    :aria-label="ariaLabel"
  >
    <slot :days="parts.days" :hours="parts.hours" :minutes="parts.minutes" :seconds="parts.seconds" :formatted="formatted">
      {{ formatted }}
    </slot>
  </span>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KCountDown' });

type CountDownPart = 'root';

interface KCountDownProps {
  time?: number;
  format?: string;
  autoStart?: boolean;
  interval?: number;
  ariaLabel?: string;
  classNames?: Partial<Record<CountDownPart, string>>;
  styles?: Partial<Record<CountDownPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KCountDownProps>(), {
  time: 0,
  format: 'HH:mm:ss',
  autoStart: true,
  interval: 1000,
  ariaLabel: '倒计时',
});

const emit = defineEmits<{
  change: [remaining: number];
  finish: [];
}>();

const remaining = ref(Math.max(props.time, 0));
const running = ref(false);
let timer: ReturnType<typeof setInterval> | null = null;
let finished = false;

const parts = computed(() => {
  const total = Math.max(remaining.value, 0);
  const totalSeconds = Math.floor(total / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
});

const formatted = computed(() => {
  const { days, hours, minutes, seconds } = parts.value;
  return props.format
    .replace(/DD/g, String(days).padStart(2, '0'))
    .replace(/HH/g, String(hours).padStart(2, '0'))
    .replace(/mm/g, String(minutes).padStart(2, '0'))
    .replace(/ss/g, String(seconds).padStart(2, '0'));
});

function stop() {
  if (timer) clearInterval(timer);
  timer = null;
  running.value = false;
}

function tick() {
  remaining.value = Math.max(remaining.value - props.interval, 0);
  emit('change', remaining.value);
  if (remaining.value <= 0) {
    stop();
    if (!finished) {
      finished = true;
      emit('finish');
    }
  }
}

function start() {
  stop();
  if (remaining.value <= 0) {
    if (!finished) {
      finished = true;
      emit('finish');
    }
    return;
  }
  running.value = true;
  timer = setInterval(tick, Math.max(props.interval, 100));
}

function reset(next?: number) {
  stop();
  remaining.value = Math.max(next ?? props.time, 0);
  finished = false;
  emit('change', remaining.value);
}

function pause() {
  stop();
}

watch(
  () => props.time,
  value => reset(value),
);

watch(
  () => props.autoStart,
  auto => (auto ? start() : pause()),
);

onMounted(() => {
  if (props.autoStart) start();
});

onBeforeUnmount(stop);

defineExpose({ start, pause, reset, remaining });
</script>

<style>
.k-count-down {
  color: var(--k-color-text);
  font-family: var(--k-font-family);
  font-size: var(--k-font-size);
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  letter-spacing: 0.02em;
}
</style>