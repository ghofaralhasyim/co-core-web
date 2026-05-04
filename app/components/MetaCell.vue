<template>
  <div class="space-y-0.5">
    <div class="text-terminal-subtle text-xs tracking-widest uppercase">
      {{ label }}
    </div>
    <div class="text-terminal-bright text-sm font-mono truncate" :title="value">
      {{ value }}
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ label: string; value: string }>();
</script>
