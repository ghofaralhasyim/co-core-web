<script setup lang="ts">
import type { ReviewResult } from "~/types";

const props = defineProps<{ result: ReviewResult }>();

const barColor = computed(
  () =>
    ({
      high: "bg-terminal-red",
      medium: "bg-terminal-amber",
      low: "bg-terminal-blue",
    })[props.result.Severity] ?? "bg-terminal-dim",
);

const rowBg = computed(
  () =>
    ({
      high: "border-l-2 border-l-terminal-red/30",
      medium: "border-l-2 border-l-terminal-amber/30",
      low: "border-l-2 border-l-terminal-blue/30",
    })[props.result.Severity] ?? "",
);
</script>

<template>
  <div
    class="px-5 py-4 hover:bg-terminal-muted/20 transition-colors animate-slide-in"
    :class="rowBg"
  >
    <div class="flex items-start gap-4">
      <!-- Left: severity bar -->
      <div class="flex flex-col items-center gap-1 pt-0.5 shrink-0">
        <div class="w-0.5 h-8 rounded-full" :class="barColor" />
      </div>

      <!-- Center: main content -->
      <div class="flex-1 min-w-0 space-y-2">
        <!-- Line + agent + severity -->
        <div class="flex items-center gap-2.5 flex-wrap">
          <span class="text-terminal-subtle text-xs tabular-nums">
            L<span class="text-terminal-bright">{{ result.Line }}</span>
          </span>
          <SeverityPill
            :severity="result.Severity"
            :count="0"
            class="[&>span]:hidden"
          />
          <span
            class="text-terminal-dim text-xs px-1.5 py-0.5 border border-terminal-muted/50"
          >
            {{ result.Agent }}
          </span>
          <span class="text-terminal-subtle text-xs tabular-nums ml-auto">
            {{ Math.round(result.Confidence * 100) }}% confidence
          </span>
        </div>

        <!-- Issue -->
        <p class="text-terminal-bright text-sm leading-relaxed">
          {{ result.Issue }}
        </p>

        <!-- Suggestion -->
        <p
          v-if="result.Suggestion"
          class="text-terminal-text text-xs leading-relaxed"
        >
          <span class="text-terminal-green mr-1.5">→</span
          >{{ result.Suggestion }}
        </p>

        <!-- Code snippet -->
        <div v-if="result.CodeSnippet" class="mt-2">
          <pre
            class="bg-terminal-bg border border-terminal-border px-3 py-2.5 text-xs text-terminal-text overflow-x-auto whitespace-pre leading-relaxed scrollbar-thin"
            >{{ result.CodeSnippet }}</pre
          >
        </div>
      </div>
    </div>
  </div>
</template>
