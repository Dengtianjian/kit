<template>
  <div
    data-part="root"
    class="k-tree"
    :class="[
      {
        'is-block-node': blockNode,
        'is-show-line': showLine,
        'is-disabled': disabled,
      },
      classNames?.root,
    ]"
    :style="styles?.root"
    role="tree"
    :aria-multiselectable="multiple || checkable || undefined"
  >
    <div
      v-for="(row, index) in visibleRows"
      :key="row.key"
      :ref="el => setRowEl(el, index)"
      data-part="node"
      class="k-tree__node"
      :class="[
        {
          'is-selected': selectedSet.has(row.node.value),
          'is-checked': checkStateOf(row).checked,
          'is-disabled': disabled || row.node.disabled,
          'is-block': blockNode,
        },
        classNames?.node,
      ]"
      :style="[nodeStyle(row), styles?.node]"
      role="treeitem"
      :tabindex="index === focusIndex ? 0 : -1"
      :aria-expanded="hasChildren(row.node) ? expandedSet.has(row.key) : undefined"
      :aria-selected="selectable ? selectedSet.has(row.node.value) : undefined"
      :aria-checked="checkable ? (checkStateOf(row).checked ? true : checkStateOf(row).indeterminate ? 'mixed' : false) : undefined"
      :aria-disabled="disabled || row.node.disabled || undefined"
      @click="onNodeClick(row)"
      @focus="focusIndex = index"
      @keydown="onKeydown($event, row, index)"
    >
      <span
        data-part="caret"
        class="k-tree__caret"
        :class="{ 'is-expanded': expandedSet.has(row.key), 'is-loading': loadingSet.has(row.key) }"
        :style="styles?.caret"
        aria-hidden="true"
        @click.stop="toggleExpand(row)"
      >
        <svg v-if="hasChildren(row.node)" viewBox="0 0 16 16" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
      </span>
      <KCheckbox
        v-if="checkable"
        data-part="checkbox"
        class="k-tree__checkbox"
        :class="classNames?.checkbox"
        :style="styles?.checkbox"
        :model-value="checkStateOf(row).checked"
        :indeterminate="checkStateOf(row).indeterminate"
        :disabled="disabled || row.node.disabled"
        :aria-label="`选择 ${row.node.label}`"
        @click.stop
        @update:model-value="checked => toggleCheck(row, checked)"
      />
      <span data-part="title" class="k-tree__title" :class="classNames?.title" :style="styles?.title">
        <slot name="title" :node="row.node" :row="row" :selected="selectedSet.has(row.node.value)" :checked="checkStateOf(row).checked">
          {{ row.node.label }}
        </slot>
      </span>
    </div>
    <div v-if="!visibleRows.length" data-part="empty" class="k-tree__empty" :class="classNames?.empty" :style="styles?.empty">
      <slot name="empty">{{ emptyText }}</slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import type { CSSProperties, VNodeChild } from 'vue';
import KCheckbox from '../../data-entry/Checkbox/Checkbox.vue';
import {
  collectSubtreeValues,
  flattenTreeOptions,
  toggleTreeChecked,
  treeCheckState,
} from '../../../utils/tree';
import type { KTreeOption, KTreeRow } from '../../../utils/tree';

defineOptions({ name: 'KTree' });

type TreeKey = string | number;
type TreePart = 'root' | 'node' | 'caret' | 'title' | 'checkbox' | 'empty';

export type KTreeData = (KTreeOption & { isLeaf?: boolean; children?: KTreeData[] })[];

interface KTreeProps {
  data: KTreeData;
  checkable?: boolean;
  selectable?: boolean;
  multiple?: boolean;
  checkStrictly?: boolean;
  defaultExpandAll?: boolean;
  expandOnClickNode?: boolean;
  indent?: number;
  blockNode?: boolean;
  showLine?: boolean;
  disabled?: boolean;
  emptyText?: string;
  loadData?: (node: KTreeData[number]) => Promise<KTreeData | void>;
  classNames?: Partial<Record<TreePart, string>>;
  styles?: Partial<Record<TreePart, CSSProperties>>;
}

const props = withDefaults(defineProps<KTreeProps>(), {
  checkable: false,
  selectable: true,
  multiple: false,
  checkStrictly: false,
  defaultExpandAll: false,
  expandOnClickNode: false,
  indent: 20,
  blockNode: true,
  showLine: false,
  disabled: false,
  emptyText: '暂无数据',
  loadData: undefined,
  classNames: undefined,
  styles: undefined,
});

const emit = defineEmits<{
  expand: [keys: TreeKey[], node: KTreeData[number], expanded: boolean];
  select: [keys: TreeKey[], node: KTreeData[number], selected: boolean];
  check: [keys: TreeKey[], node: KTreeData[number], checked: boolean];
}>();

const expandedModel = defineModel<TreeKey[]>('expandedKeys', { default: undefined });
const selectedModel = defineModel<TreeKey[]>('selectedKeys', { default: undefined });
const checkedModel = defineModel<TreeKey[]>('checkedKeys', { default: undefined });

const loadedChildren = ref<Record<string, KTreeData>>({});
const loadingSet = ref(new Set<string>());
const focusIndex = ref(0);
const rowEls = ref<(HTMLElement | null)[]>([]);
function setRowEl(el: unknown, index: number) {
  rowEls.value[index] = (el as HTMLElement | null) ?? null;
}

const mergedData = computed<KTreeData>(() => {
  if (!props.loadData) return props.data;
  const mapNode = (node: KTreeData[number], path: TreeKey[]): KTreeData[number] => {
    const key = path.map(part => `${typeof part}:${String(part)}`).join('\u0001');
    const children = loadedChildren.value[key] ?? (node.children as KTreeData | undefined);
    return {
      ...node,
      ...(children ? { children: children.map(child => mapNode(child, [...path, node.value])) } : {}),
    };
  };
  return props.data.map(node => mapNode(node, [node.value]));
});
const rows = computed(() => flattenTreeOptions(mergedData.value));

const initialExpanded = (() => {
  if (!props.defaultExpandAll) return [];
  return rows.value.filter(row => row.node.children?.length).map(row => row.key);
})();
const internalExpanded = ref<TreeKey[]>(initialExpanded);
const expandedKeys = computed(() => expandedModel.value ?? internalExpanded.value);
const expandedSet = computed(() => new Set(expandedKeys.value));

const internalSelected = ref<TreeKey[]>([]);
const selectedKeys = computed(() => selectedModel.value ?? internalSelected.value);
const selectedSet = computed(() => new Set(selectedKeys.value));

const internalChecked = ref<TreeKey[]>([]);
const checkedKeys = computed(() => checkedModel.value ?? internalChecked.value);
const checkedSet = computed(() => new Set(checkedKeys.value));

const visibleRows = computed(() => {
  const visible: KTreeRow<KTreeOption>[] = [];
  for (const row of rows.value) {
    const isVisible = row.path.slice(0, -1).every((_, index) => {
      const parentPath = row.path.slice(0, index + 1);
      const parent = rows.value.find(item => item.path.length === parentPath.length && item.path.every((part, i) => part === parentPath[i]));
      return parent ? expandedSet.value.has(parent.key) : false;
    });
    if (isVisible) visible.push(row);
  }
  return visible;
});

watch(
  () => props.data,
  () => {
    loadedChildren.value = {};
    loadingSet.value = new Set();
    focusIndex.value = 0;
  },
);

function hasChildren(node: KTreeOption) {
  return Boolean(node.children?.length || (props.loadData && !(node as KTreeData[number]).isLeaf));
}

function checkStateOf(row: KTreeRow<KTreeOption>) {
  if (!props.checkable) return { checked: false, indeterminate: false };
  if (props.checkStrictly || !row.node.children?.length) {
    return { checked: checkedSet.value.has(row.node.value), indeterminate: false };
  }
  return treeCheckState(row.node, checkedSet.value);
}

function nodeStyle(row: KTreeRow<KTreeOption>): CSSProperties {
  return {
    paddingLeft: `${row.level * props.indent}px`,
  } as CSSProperties;
}

function commitExpanded(keys: TreeKey[]) {
  if (expandedModel.value === undefined) internalExpanded.value = keys;
  else expandedModel.value = keys;
}
function commitSelected(keys: TreeKey[]) {
  if (selectedModel.value === undefined) internalSelected.value = keys;
  else selectedModel.value = keys;
}
function commitChecked(keys: TreeKey[]) {
  if (checkedModel.value === undefined) internalChecked.value = keys;
  else checkedModel.value = keys;
}

async function toggleExpand(row: KTreeRow<KTreeOption>) {
  if (props.disabled || row.node.disabled || !hasChildren(row.node)) return;
  const expanded = expandedSet.value.has(row.key);
  if (!expanded && props.loadData && !row.node.children?.length && !loadedChildren.value[row.key]) {
    loadingSet.value = new Set([...loadingSet.value, row.key]);
    try {
      const children = await props.loadData(row.node);
      if (children) loadedChildren.value = { ...loadedChildren.value, [row.key]: children };
    } finally {
      const next = new Set(loadingSet.value);
      next.delete(row.key);
      loadingSet.value = next;
    }
  }
  if (expanded) commitExpanded(expandedKeys.value.filter(key => key !== row.key));
  else commitExpanded([...expandedKeys.value, row.key]);
  emit('expand', expandedKeys.value, row.node, !expanded);
}

function selectNode(row: KTreeRow<KTreeOption>) {
  if (!props.selectable || props.disabled || row.node.disabled) return;
  const selected = selectedSet.value.has(row.node.value);
  const next = props.multiple
    ? selected
      ? selectedKeys.value.filter(key => key !== row.node.value)
      : [...selectedKeys.value, row.node.value]
    : selected
      ? []
      : [row.node.value];
  commitSelected(next);
  emit('select', next, row.node, !selected);
}

function onNodeClick(row: KTreeRow<KTreeOption>) {
  if (props.expandOnClickNode && hasChildren(row.node)) {
    void toggleExpand(row);
    return;
  }
  selectNode(row);
}

function toggleCheck(row: KTreeRow<KTreeOption>, checked: boolean) {
  if (props.disabled || row.node.disabled) return;
  const next = props.checkStrictly
    ? new Set(checkedSet.value)
    : toggleTreeChecked(mergedData.value, new Set(checkedSet.value), row.node.value, checked);
  if (props.checkStrictly) {
    if (checked) next.add(row.node.value);
    else next.delete(row.node.value);
  }
  const keys = [...next];
  commitChecked(keys);
  emit('check', keys, row.node, checked);
}

function onKeydown(event: KeyboardEvent, row: KTreeRow<KTreeOption>, index: number) {
  if (event.key === 'ArrowRight') {
    if (hasChildren(row.node) && !expandedSet.value.has(row.key)) {
      event.preventDefault();
      void toggleExpand(row);
    } else if (index + 1 < visibleRows.value.length) {
      event.preventDefault();
      focusRow(index + 1);
    }
  } else if (event.key === 'ArrowLeft') {
    if (expandedSet.value.has(row.key)) {
      event.preventDefault();
      void toggleExpand(row);
    }
  } else if (event.key === 'ArrowDown') {
    event.preventDefault();
    focusRow(Math.min(index + 1, visibleRows.value.length - 1));
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    focusRow(Math.max(index - 1, 0));
  } else if (event.key === 'Enter') {
    event.preventDefault();
    selectNode(row);
  } else if (event.key === ' ') {
    event.preventDefault();
    if (props.checkable) toggleCheck(row, !checkStateOf(row).checked);
    else selectNode(row);
  } else if (event.key === 'Home') {
    event.preventDefault();
    focusRow(0);
  } else if (event.key === 'End') {
    event.preventDefault();
    focusRow(visibleRows.value.length - 1);
  }
}

function focusRow(index: number) {
  focusIndex.value = index;
  nextTick(() => rowEls.value[index]?.focus());
}

defineSlots<{
  title?(scope: { node: KTreeData[number]; row: KTreeRow<KTreeOption>; selected: boolean; checked: boolean }): VNodeChild;
  empty?(): VNodeChild;
}>();
</script>

<style>
.k-tree {
  --k-tree-row-height: 34px;
  --k-tree-padding-x: 8px;
  --k-tree-indent: 20px;

  color: var(--k-color-text);
  font-size: var(--k-font-size);
}
.k-tree__node {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: var(--k-tree-row-height);
  padding: 0 var(--k-tree-padding-x);
  border-radius: var(--k-border-radius-sm);
  cursor: pointer;
  transition: background-color var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-tree__node:hover {
  background: var(--k-color-bg-hover);
}
.k-tree__node.is-selected {
  background: var(--k-color-primary-bg);
}
.k-tree__node:focus-visible {
  outline: none;
  box-shadow: var(--k-control-outline);
}
.k-tree__node.is-disabled {
  color: var(--k-color-text-quaternary);
  cursor: not-allowed;
}
.k-tree__caret {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 16px;
  height: 16px;
  color: var(--k-color-text-tertiary);
  transform: rotate(0deg);
  transition: transform var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-tree__caret.is-expanded {
  transform: rotate(90deg);
}
.k-tree__caret.is-loading svg {
  opacity: 0.35;
  animation: k-tree-spin 0.8s linear infinite;
}
.k-tree__checkbox {
  flex: none;
}
.k-tree__title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.k-tree__empty {
  padding: 24px 8px;
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
  text-align: center;
}
.k-tree.is-show-line .k-tree__node::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 15px;
  border-left: 1px solid var(--k-color-border-secondary);
  pointer-events: none;
}
@keyframes k-tree-spin {
  to {
    transform: rotate(360deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .k-tree__node,
  .k-tree__caret {
    transition: none;
  }
  .k-tree__caret.is-loading svg {
    animation: none;
  }
}
</style>