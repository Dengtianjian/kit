<template>
  <KPopup
    v-model:open="open"
    v-bind="$attrs"
    placement="center"
    :round="true"
    @close="$emit('close')"
    @opened="$emit('opened')"
  >
    <template v-for="(_, name) in $slots" #[name]="scope">
      <slot :name="name" v-bind="scope" />
    </template>
  </KPopup>
</template>

<script setup lang="ts">
import { useAttrs } from 'vue';
import KPopup from '../Popup/Popup.vue';

defineOptions({ name: 'KCenterPopup', inheritAttrs: false });

useAttrs();
const open = defineModel<boolean>('open', { default: false });
defineEmits<{ close: []; opened: [] }>();
</script>