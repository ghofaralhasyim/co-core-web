<script setup lang="ts">
import type { Project, ReviewJob } from "~/types";

const props = defineProps<{
  project: Project;
  rescanning?: boolean;
}>();

defineEmits<{
  rescan: [id: number];
  "view-jobs": [project: Project];
  "view-arch": [project: Project];
}>();

// Derive stats from embedded jobs (if present) or zero out
const jobs = computed(() => props.project.ReviewJobs ?? []);
const totalJobs = computed(() => jobs.value.length);
const doneJobs = computed(
  () => jobs.value.filter((j) => j.Status === "done").length,
);
const failedJobs = computed(
  () => jobs.value.filter((j) => j.Status === "failed").length,
);
const latestJob = computed((): ReviewJob | undefined => jobs.value.at(0));

const lastRunAt = computed(() => {
  const j = latestJob.value;
  if (!j) return "—";
  return formatRelative(j.StartedAt ?? j.CreatedAt);
});

function formatRelative(iso: string | null): string {
  if (!iso) return "—";
  const diff = Date.now() - new Date(iso).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}
</script>
<template>
  <div
    class="border border-terminal-border bg-terminal-surface hover:border-terminal-dim transition-all duration-200 animate-slide-in group"
  >
    <!-- Card header -->
    <div
      class="px-5 py-4 flex items-start gap-4 border-b border-terminal-border/60"
    >
      <!-- Arch indicator dot -->
      <div class="mt-1 shrink-0">
        <div
          class="w-2.5 h-2.5 rounded-full border-2 transition-colors"
          :class="{
            'border-terminal-green  bg-terminal-green/30': project.ArchScanned,
            'border-terminal-amber  bg-terminal-amber/20':
              !project.ArchScanned && project.LocalPath,
            'border-terminal-dim    bg-transparent':
              !project.ArchScanned && !project.LocalPath,
          }"
          :title="
            project.ArchScanned ? 'Architecture scanned' : 'Not yet scanned'
          "
        />
      </div>

      <!-- Project ID + meta -->
      <div class="flex-1 min-w-0 space-y-1">
        <div class="flex items-center gap-3 flex-wrap">
          <h2 class="text-terminal-bright font-mono text-sm font-bold truncate">
            {{ project.GitLabID }}
          </h2>
          <span
            v-if="project.Name && project.Name !== project.GitLabID"
            class="text-terminal-subtle text-xs truncate"
          >
            {{ project.Name }}
          </span>
        </div>

        <div
          class="flex items-center gap-4 text-xs text-terminal-subtle flex-wrap"
        >
          <span v-if="project.LocalPath" class="flex items-center gap-1.5">
            <span class="text-terminal-dim">⎇</span>
            <span
              class="font-mono truncate max-w-[260px]"
              :title="project.LocalPath"
            >
              {{ project.LocalPath }}
            </span>
          </span>
          <span class="text-terminal-dim">
            added {{ formatRelative(project.CreatedAt) }}
          </span>
        </div>
      </div>

      <!-- Actions -->
      <div class="flex items-center gap-2 shrink-0">
        <button
          class="px-3 py-1.5 text-xs tracking-widest uppercase border transition-all border-terminal-border text-terminal-subtle hover:border-terminal-blue hover:text-terminal-blue"
          @click="$emit('view-arch', project)"
        >
          arch
        </button>
        <button
          class="px-3 py-1.5 text-xs tracking-widest uppercase border transition-all border-terminal-border text-terminal-subtle hover:border-terminal-amber hover:text-terminal-amber"
          @click="$emit('view-jobs', project)"
        >
          jobs
        </button>
        <NuxtLink
          :to="`/projects/?project=${encodeURIComponent(project.GitLabID)}`"
          class="px-3 py-1.5 text-xs tracking-widest uppercase border transition-all border-terminal-green/40 text-terminal-green hover:bg-terminal-green/10 hover:border-terminal-green"
        >
          review →
        </NuxtLink>
      </div>
    </div>

    <!-- Stats row -->
    <div
      class="px-5 py-3 flex items-center gap-0 divide-x divide-terminal-border/60"
    >
      <StatCell label="total runs" :value="String(totalJobs)" class="pr-6" />

      <StatCell
        label="passed"
        :value="String(doneJobs)"
        :highlight="doneJobs > 0 ? 'green' : 'none'"
        class="px-6"
      />

      <StatCell
        label="failed"
        :value="String(failedJobs)"
        :highlight="failedJobs > 0 ? 'red' : 'none'"
        class="px-6"
      />

      <StatCell label="last run" :value="lastRunAt" class="px-6" />

      <!-- Arch status -->
      <div class="pl-6 flex-1">
        <div
          class="text-xs text-terminal-subtle tracking-wider uppercase mb-0.5"
        >
          arch context
        </div>
        <div class="flex items-center gap-2">
          <span
            class="text-xs font-bold"
            :class="{
              'text-terminal-green': project.ArchScanned,
              'text-terminal-dim': !project.ArchScanned,
            }"
          >
            {{ project.ArchScanned ? "✓ ready" : "— pending" }}
          </span>
          <span v-if="project.ArchScannedAt" class="text-terminal-dim text-xs">
            {{ formatRelative(project.ArchScannedAt) }}
          </span>
          <button
            class="ml-auto text-xs tracking-widest uppercase px-2.5 py-1 border transition-all border-terminal-border text-terminal-dim hover:border-terminal-amber/60 hover:text-terminal-amber disabled:opacity-30 disabled:cursor-not-allowed"
            :disabled="rescanning"
            @click="$emit('rescan', project.ID)"
          >
            <span :class="{ 'animate-spin inline-block': rescanning }">⟳</span>
            rescan
          </button>
        </div>
      </div>
    </div>

    <!-- Last job progress bar (only if most recent job is running) -->
    <div v-if="latestJob?.Status === 'running'" class="px-5 pb-3">
      <div
        class="flex items-center justify-between text-xs text-terminal-subtle mb-1.5"
      >
        <span class="flex items-center gap-1.5">
          <span class="animate-blink text-terminal-amber">▶</span>
          review in progress · {{ latestJob.CurrentFile || "…" }}
        </span>
        <span class="tabular-nums">
          {{ latestJob.ProcessedFiles }}/{{ latestJob.TotalFiles }}
        </span>
      </div>
      <div class="h-0.5 bg-terminal-muted overflow-hidden">
        <div
          class="h-full bg-terminal-amber transition-all duration-500"
          :style="{
            width:
              latestJob.TotalFiles > 0
                ? Math.round(
                    (latestJob.ProcessedFiles / latestJob.TotalFiles) * 100,
                  ) + '%'
                : '0%',
          }"
        />
      </div>
    </div>
  </div>
</template>
