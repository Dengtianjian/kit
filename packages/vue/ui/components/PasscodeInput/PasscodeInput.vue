<template>
  <KPinInput
    v-model="model"
    v-bind="$attrs"
    :mask="mask"
    :size="size"
    :status="status"
    :variant="variant"
    :disabled="disabled"
    :aria-label="ariaLabel"
  />
</template>

<script setup lang="ts">
import KPinInput from '../PinInput/PinInput.vue';
import type { KPinInputSize, KPinInputStatus } from '../PinInput/PinInput.vue';

defineOptions({ name: 'KPasscodeInput', inheritAttrs: false });

interface KPasscodeInputProps {
  mask?: boolean;
  size?: KPinInputSize;
  status?: KPinInputStatus;
  variant?: 'outlined' | 'filled' | 'borderless' | 'underlined';
  disabled?: boolean;
  ariaLabel?: string;
}

withDefaults(defineProps<KPasscodeInputProps>(), {
  mask: true,
  size: 'md',
  status: undefined,
  disabled: false,
  ariaLabel: '密码',
});

const model = defineModel<string>({ default: '' });
</script>