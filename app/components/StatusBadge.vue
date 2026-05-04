<script setup lang="ts">
import type { JobStatus } from "~/types";

defineProps<{ status: JobStatus }>();

const styles: Record<JobStatus, string> = {
  queued: "border-terminal-dim  text-terminal-subtle bg-terminal-muted/30",
  running: "border-terminal-amber text-terminal-amber bg-terminal-amber/5",
  done: "border-terminal-green text-terminal-green bg-terminal-green/5",
  failed: "border-terminal-red  text-terminal-red   bg-terminal-red/5",
};
const dotStyles: Record<JobStatus, string> = {
  queued: "bg-terminal-subtle",
  running: "bg-terminal-amber animate-pulse",
  done: "bg-terminal-green",
  failed: "bg-terminal-red",
};
</script>

<template>
  <span
    class="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs tracking-widest uppercase font-bold border"
    :class="styles[status]"
  >
    <span :class="dotStyles[status]" class="w-1.5 h-1.5 rounded-full" />
    {{ status }}
  </span>
</template>
