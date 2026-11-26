<template>
  <KActionSheet
    v-model:open="open"
    v-bind="$attrs"
    layout="grid"
    :columns="columns"
    :title="title"
    :width="width"
    :cancel-text="cancelText"
    @select="$emit('select', $event)"
    @cancel="$emit('cancel')"
    @close="$emit('close')"
  >
    <template v-for="(_, name) in $slots" #[name]="scope">
      <slot :name="name" v-bind="scope" />
    </template>
  </KActionSheet>
</template>

<script setup lang="ts">
import KActionSheet from '../ActionSheet/ActionSheet.vue';
import type { KActionSheetAction } from '../ActionSheet/ActionSheet.vue';

defineOptions({ name: 'KShareSheet', inheritAttrs: false });

interface KShareSheetProps {
  title?: string;
  columns?: number;
  cancelText?: string;
  width?: number | string;
}

withDefaults(defineProps<KShareSheetProps>(), {
  title: '分享到',
  columns: 4,
  cancelText: '取消',
  width: undefined,
});

const open = defineModel<boolean>('open', { default: false });
defineEmits<{
  select: [action: KActionSheetAction];
  cancel: [];
  close: [];
}>();
</script>