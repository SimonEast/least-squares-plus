<script setup lang="ts">
import { onMounted, ref, watch, nextTick } from 'vue';
import { mountDocsVisuals } from '../../../playground/docs-visuals.js';

defineProps<{
  name:
    | 'loss-slider'
    | 'degree-slider'
    | 'traverse-closure'
    | 'rigid-fenceline'
    | 'bell-curve-weights'
    | 'zigzag-vs-matrix'
    | 'taylor-zoom'
    | 'triangle-tolerance'
    | 'traverse-vs-network'
    | 'distance-scaling'
    | 'qr-precision-digits'
    | 'lm-damping-leash'
    | 'irls-weights';
}>();

const host = ref<HTMLElement | null>(null);

async function initVisual() {
  await nextTick();
  if (host.value) {
    mountDocsVisuals(host.value);
  }
}

onMounted(initVisual);
watch(host, (el) => {
  if (el) mountDocsVisuals(el);
});
</script>

<template>
  <ClientOnly>
    <div ref="host">
      <div class="docs-figure" :data-visual="name"></div>
    </div>
  </ClientOnly>
</template>
