<script setup lang="ts">
import type { Severity } from "~/types";

defineProps<{ severity: Severity; count: number }>();

const styles: Record<Severity, string> = {
  high: "border-terminal-red/50   text-terminal-red   bg-terminal-red/5",
  medium: "border-terminal-amber/50 text-terminal-amber bg-terminal-amber/5",
  low: "border-terminal-blue/40  text-terminal-blue  bg-terminal-blue/5",
};
</script>

<template>
  <span
    class="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-bold tracking-wider border"
    :class="styles[severity]"
  >
    {{ severity }} <span class="opacity-70">{{ count }}</span>
  </span>
</template>
