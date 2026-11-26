<template>
  <div
    data-part="root"
    class="k-infinite-scroll"
    :class="classNames?.root"
    :style="styles?.root"
    role="feed"
    :aria-busy="loading || undefined"
    :aria-label="ariaLabel"
  >
    <slot />
    <div ref="sentinelRef" data-part="sentinel" class="k-infinite-scroll__sentinel" :style="{ height: `${Math.max(distance, 1)}px` }" aria-hidden="true" />
    <div data-part="footer" class="k-infinite-scroll__footer" :class="classNames?.footer" :style="styles?.footer">
      <slot v-if="loading" name="loading">
        <span class="k-infinite-scroll__spinner" aria-hidden="true" />
        {{ loadingText }}
      </slot>
      <slot v-else-if="finished" name="finished">{{ finishedText }}</slot>
      <slot v-else name="idle">{{ idleText }}</slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KInfiniteScroll' });

type InfiniteScrollPart = 'root' | 'footer';

interface KInfiniteScrollProps {
  loading?: boolean;
  finished?: boolean;
  disabled?: boolean;
  distance?: number;
  immediateCheck?: boolean;
  loadingText?: string;
  finishedText?: string;
  idleText?: string;
  ariaLabel?: string;
  classNames?: Partial<Record<InfiniteScrollPart, string>>;
  styles?: Partial<Record<InfiniteScrollPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KInfiniteScrollProps>(), {
  loading: false,
  finished: false,
  disabled: false,
  distance: 40,
  immediateCheck: true,
  loadingText: '加载中…',
  finishedText: '没有更多了',
  idleText: '上拉加载更多',
  ariaLabel: '滚动加载列表',
});

const emit = defineEmits<{
  load: [];
}>();

const sentinelRef = ref<HTMLElement | null>(null);
let observer: IntersectionObserver | null = null;
let requested = false;

function canLoad() {
  return !props.disabled && !props.loading && !props.finished;
}

function trigger() {
  if (!canLoad() || requested) return;
  requested = true;
  emit('load');
}

function checkVisible() {
  const el = sentinelRef.value;
  if (!el || typeof window === 'undefined' || !canLoad()) return;
  const rect = el.getBoundingClientRect();
  const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
  if (rect.top <= viewportHeight + props.distance) trigger();
}

function setupObserver() {
  if (typeof IntersectionObserver === 'undefined' || !sentinelRef.value) return;
  observer?.disconnect();
  observer = new IntersectionObserver(
    entries => {
      if (entries.some(entry => entry.isIntersecting)) trigger();
    },
    { rootMargin: `0px 0px ${Math.max(props.distance, 0)}px 0px` },
  );
  observer.observe(sentinelRef.value);
}

watch(
  () => props.loading,
  loading => {
    if (!loading) {
      requested = false;
      nextTick(() => {
        checkVisible();
        setupObserver();
      });
    }
  },
);

watch(
  () => [props.finished, props.disabled, props.distance],
  () => nextTick(() => {
    setupObserver();
    checkVisible();
  }),
);

onMounted(() => {
  setupObserver();
  if (props.immediateCheck) nextTick(checkVisible);
});

onBeforeUnmount(() => {
  observer?.disconnect();
});

defineExpose({ check: () => { requested = false; checkVisible(); } });
</script>

<style>
.k-infinite-scroll {
  width: 100%;
  font-family: var(--k-font-family);
}
.k-infinite-scroll__sentinel {
  width: 100%;
}
.k-infinite-scroll__footer {
  display: flex;
  min-height: 40px;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
}
.k-infinite-scroll__spinner {
  width: 14px;
  height: 14px;
  border: 2px solid var(--k-color-border-secondary);
  border-top-color: var(--k-color-primary);
  border-radius: 50%;
  animation: k-infinite-spin 0.8s linear infinite;
}
@keyframes k-infinite-spin {
  to { transform: rotate(360deg); }
}
@media (prefers-reduced-motion: reduce) {
  .k-infinite-scroll__spinner { animation: none; }
}
</style>