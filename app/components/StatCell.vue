<script setup lang="ts">
defineOptions({ inheritAttrs: false });

const props = defineProps<{
  label: string;
  value: string;
  highlight?: "green" | "red" | "amber" | "none";
}>();

const valueClass = computed(() => {
  switch (props.highlight) {
    case "green":
      return "text-terminal-green";
    case "red":
      return "text-terminal-red";
    case "amber":
      return "text-terminal-amber";
    default:
      return "text-terminal-bright";
  }
});
</script>

<template>
  <div :class="[$attrs.class, 'space-y-0.5']">
    <div class="text-terminal-subtle text-xs tracking-wider uppercase">
      {{ label }}
    </div>
    <div class="text-sm font-mono font-bold tabular-nums" :class="valueClass">
      {{ value }}
    </div>
  </div>
</template>
