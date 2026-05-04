<script setup lang="ts">
import { useReviewJob } from "~/compossables/reviewer/useReviewJob";
import type { Severity } from "~/types";

const {
  job,
  results,
  submit,
  loadJob,
  reset,
  resultsByFile,
  severityCounts,
  progressPct,
} = useReviewJob();

const route = useRoute();

const form = reactive({ project_id: "", mr_iid: "", ref: "" });
const loadJobId = ref<number | null>(null);
const isLoading = ref(false);
const submitError = ref<string | null>(null);

onMounted(() => {
  // Pre-fill from ?project= (set by projects page "review →" button)
  if (route.query.project) {
    form.project_id = String(route.query.project);
  }
  // Auto-load job from ?job= (set by projects page "open →" link)
  if (route.query.job) {
    const id = Number(route.query.job);
    if (!isNaN(id)) {
      loadJobId.value = id;
      handleLoadJob();
    }
  }
});

async function handleSubmit() {
  submitError.value = null;
  isLoading.value = true;
  try {
    await submit({
      project_id: form.project_id,
      mr_iid: form.mr_iid || undefined,
      ref: form.ref || undefined,
    });
  } catch (e: unknown) {
    submitError.value = e instanceof Error ? e.message : "Unexpected error";
  } finally {
    isLoading.value = false;
  }
}

async function handleLoadJob() {
  if (!loadJobId.value) return;
  submitError.value = null;
  isLoading.value = true;
  try {
    await loadJob(loadJobId.value);
  } catch (e: unknown) {
    submitError.value = e instanceof Error ? e.message : "Unexpected error";
  } finally {
    isLoading.value = false;
  }
}

function handleReset() {
  reset();
  submitError.value = null;
}

const severityFilter = ref<"all" | Severity>("all");
const expandAll = ref(false);
const openFiles = ref<Set<string>>(new Set());

watch(results, () => {
  openFiles.value = new Set(resultsByFile.value.keys());
});
watch(expandAll, (val) => {
  openFiles.value = val ? new Set(resultsByFile.value.keys()) : new Set();
});

const filteredByFile = computed(() => {
  if (severityFilter.value === "all") return resultsByFile.value;
  const out = new Map<string, typeof results.value>();
  for (const [file, rows] of resultsByFile.value) {
    const filtered = rows.filter((r) => r.Severity === severityFilter.value);
    if (filtered.length) out.set(file, filtered);
  }
  return out;
});

function toggleFile(file: string) {
  const s = new Set(openFiles.value);
  s.has(file) ? s.delete(file) : s.add(file);
  openFiles.value = s;
}

function formatTime(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleTimeString("en-GB", { hour12: false });
}

function duration(start: string, end: string) {
  const ms = new Date(end).getTime() - new Date(start).getTime();
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${s % 60}s` : `${s}s`;
}
</script>

<template>
  <main class="max-w-7xl mx-auto px-6 py-10 space-y-8">
    <!-- ── Submit Form ── -->
    <section class="animate-fade-up">
      <div class="border border-terminal-border bg-terminal-surface">
        <div
          class="border-b border-terminal-border px-5 py-3 flex items-center gap-3"
        >
          <span
            class="text-terminal-green text-xs font-bold tracking-widest uppercase"
            >// submit</span
          >
          <div class="flex-1 border-t border-terminal-muted" />
        </div>

        <form class="p-5 space-y-5" @submit.prevent="handleSubmit">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="space-y-1.5">
              <label
                class="block text-terminal-subtle text-xs tracking-widest uppercase"
              >
                project_id <span class="text-terminal-green">*</span>
              </label>
              <input
                v-model="form.project_id"
                type="text"
                required
                placeholder="group/repository"
                class="w-full bg-terminal-bg border border-terminal-border px-3 py-2.5 text-sm text-terminal-bright placeholder-terminal-dim focus:outline-none focus:border-terminal-green focus:ring-1 focus:ring-terminal-green/20 transition-colors"
              />
            </div>

            <div class="space-y-1.5">
              <label
                class="block text-terminal-subtle text-xs tracking-widest uppercase"
                >mr_iid</label
              >
              <input
                v-model="form.mr_iid"
                type="text"
                placeholder="42"
                class="w-full bg-terminal-bg border border-terminal-border px-3 py-2.5 text-sm text-terminal-bright placeholder-terminal-dim focus:outline-none focus:border-terminal-green focus:ring-1 focus:ring-terminal-green/20 transition-colors"
              />
            </div>

            <div class="space-y-1.5">
              <label
                class="block text-terminal-subtle text-xs tracking-widest uppercase"
                >ref / sha</label
              >
              <input
                v-model="form.ref"
                type="text"
                placeholder="abc1234 or main"
                class="w-full bg-terminal-bg border border-terminal-border px-3 py-2.5 text-sm text-terminal-bright placeholder-terminal-dim focus:outline-none focus:border-terminal-green focus:ring-1 focus:ring-terminal-green/20 transition-colors"
              />
            </div>

            <div class="space-y-1.5">
              <label
                class="block text-terminal-subtle text-xs tracking-widest uppercase"
                >or resume job_id</label
              >
              <div class="flex gap-2">
                <input
                  v-model.number="loadJobId"
                  type="number"
                  placeholder="7"
                  class="flex-1 bg-terminal-bg border border-terminal-border px-3 py-2.5 text-sm text-terminal-bright placeholder-terminal-dim focus:outline-none focus:border-terminal-blue focus:ring-1 focus:ring-terminal-blue/20 transition-colors"
                />
                <button
                  type="button"
                  :disabled="!loadJobId || isLoading"
                  class="px-4 py-2.5 border border-terminal-blue/40 text-terminal-blue text-xs tracking-widest uppercase hover:bg-terminal-blue/10 hover:border-terminal-blue disabled:opacity-30 transition-all disabled:cursor-not-allowed"
                  @click="handleLoadJob"
                >
                  load
                </button>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-4 pt-1">
            <button
              type="submit"
              :disabled="isLoading || !form.project_id"
              class="px-6 py-2.5 bg-terminal-green/10 border border-terminal-green text-terminal-green text-xs tracking-[0.2em] uppercase font-bold hover:bg-terminal-green/20 disabled:opacity-30 disabled:cursor-not-allowed transition-all active:scale-[0.98]"
            >
              <span v-if="isLoading" class="flex items-center gap-2">
                <span class="animate-blink">▋</span> submitting
              </span>
              <span v-else>▶ run review</span>
            </button>

            <button
              v-if="job"
              type="button"
              class="px-4 py-2.5 border border-terminal-muted text-terminal-subtle text-xs tracking-widest uppercase hover:border-terminal-dim hover:text-terminal-text transition-all"
              @click="handleReset"
            >
              ✕ clear
            </button>

            <span v-if="submitError" class="text-terminal-red text-xs"
              >✗ {{ submitError }}</span
            >
          </div>
        </form>
      </div>
    </section>

    <!-- ── Progress Panel ── -->
    <Transition name="panel">
      <section v-if="job">
        <div class="border border-terminal-border bg-terminal-surface">
          <div
            class="border-b border-terminal-border px-5 py-3 flex items-center justify-between"
          >
            <div class="flex items-center gap-3">
              <span
                class="text-terminal-amber text-xs font-bold tracking-widest uppercase"
                >// progress</span
              >
              <div class="border-t border-terminal-muted w-24" />
            </div>
            <div class="flex items-center gap-4">
              <span class="text-xs text-terminal-subtle tabular-nums"
                >job #{{ job.ID }}</span
              >
              <StatusBadge :status="job.Status" />
            </div>
          </div>

          <div class="p-5 space-y-5">
            <div class="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <MetaCell label="project" :value="job.ProjectID.toString()" />
              <MetaCell label="mr_iid" :value="job.MRIID || '—'" />
              <MetaCell
                label="ref"
                :value="job.Ref ? job.Ref.slice(0, 10) : '—'"
              />
              <MetaCell label="branch" :value="job.SourceBranch || '—'" />
            </div>

            <div class="space-y-2">
              <div class="flex justify-between text-xs text-terminal-subtle">
                <span>
                  {{ job.ProcessedFiles }}
                  <span class="text-terminal-dim">/</span>
                  {{ job.TotalFiles }} files
                </span>
                <span class="tabular-nums text-terminal-green"
                  >{{ progressPct }}%</span
                >
              </div>
              <div class="h-1.5 bg-terminal-muted overflow-hidden">
                <div
                  class="h-full bg-terminal-green transition-all duration-500"
                  :style="{ width: progressPct + '%' }"
                />
              </div>
              <div
                v-if="job.CurrentFile && job.Status === 'running'"
                class="text-terminal-subtle text-xs truncate flex items-center gap-2"
              >
                <span class="animate-blink text-terminal-green shrink-0"
                  >▶</span
                >
                <span class="truncate">{{ job.CurrentFile }}</span>
              </div>
            </div>

            <div
              v-if="job.StartedAt"
              class="text-xs text-terminal-subtle flex gap-6"
            >
              <span
                >started
                <span class="text-terminal-text">{{
                  formatTime(job.StartedAt)
                }}</span></span
              >
              <span v-if="job.FinishedAt">
                finished
                <span class="text-terminal-text">{{
                  formatTime(job.FinishedAt)
                }}</span>
                &nbsp;·&nbsp; duration
                <span class="text-terminal-green">{{
                  duration(job.StartedAt, job.FinishedAt)
                }}</span>
              </span>
            </div>

            <div
              v-if="job.ErrorMessage"
              class="border border-terminal-red/30 bg-terminal-red/5 px-4 py-3 text-terminal-red text-xs"
            >
              ✗ {{ job.ErrorMessage }}
            </div>
          </div>
        </div>
      </section>
    </Transition>

    <!-- ── Results Panel ── -->
    <Transition name="panel">
      <section v-if="results.length > 0">
        <div class="border border-terminal-border bg-terminal-surface">
          <div
            class="border-b border-terminal-border px-5 py-3 flex items-center justify-between flex-wrap gap-3"
          >
            <div class="flex items-center gap-3">
              <span
                class="text-terminal-bright text-xs font-bold tracking-widest uppercase"
                >// findings</span
              >
              <div class="border-t border-terminal-muted w-16" />
              <span class="text-terminal-subtle text-xs"
                >{{ results.length }} total</span
              >
            </div>
            <div class="flex items-center gap-2">
              <SeverityPill
                v-if="severityCounts.high"
                severity="high"
                :count="severityCounts.high"
              />
              <SeverityPill
                v-if="severityCounts.medium"
                severity="medium"
                :count="severityCounts.medium"
              />
              <SeverityPill
                v-if="severityCounts.low"
                severity="low"
                :count="severityCounts.low"
              />
            </div>
          </div>

          <div
            class="border-b border-terminal-border px-5 py-2.5 flex items-center gap-4"
          >
            <span class="text-terminal-subtle text-xs">filter:</span>
            <button
              v-for="s in ['all', 'high', 'medium', 'low'] as const"
              :key="s"
              class="text-xs px-2.5 py-1 tracking-wider uppercase transition-all"
              :class="
                severityFilter === s
                  ? 'bg-terminal-muted text-terminal-bright'
                  : 'text-terminal-dim hover:text-terminal-text'
              "
              @click="severityFilter = s"
            >
              {{ s }}
            </button>
            <div class="flex-1" />
            <button
              class="text-xs px-2.5 py-1 tracking-wider uppercase text-terminal-dim hover:text-terminal-text transition-colors"
              @click="expandAll = !expandAll"
            >
              {{ expandAll ? "↑ collapse" : "↓ expand" }} all
            </button>
          </div>

          <div class="divide-y divide-terminal-border">
            <div v-for="[file, fileResults] in filteredByFile" :key="file">
              <button
                class="w-full flex items-center gap-3 px-5 py-3 hover:bg-terminal-muted/30 transition-colors text-left"
                @click="toggleFile(file)"
              >
                <span class="text-terminal-dim text-xs">{{
                  openFiles.has(file) ? "▼" : "▶"
                }}</span>
                <span
                  class="text-terminal-blue text-sm font-mono flex-1 truncate"
                  >{{ file }}</span
                >
                <span class="text-terminal-subtle text-xs shrink-0">
                  {{ fileResults.length }} finding{{
                    fileResults.length !== 1 ? "s" : ""
                  }}
                </span>
              </button>
              <Transition name="expand">
                <div
                  v-if="openFiles.has(file)"
                  class="divide-y divide-terminal-border/50"
                >
                  <FindingRow
                    v-for="result in fileResults"
                    :key="result.ID"
                    :result="result"
                  />
                </div>
              </Transition>
            </div>
          </div>

          <div
            v-if="filteredByFile.size === 0"
            class="px-5 py-10 text-center text-terminal-dim text-xs"
          >
            no findings matching filter "{{ severityFilter }}"
          </div>
        </div>
      </section>
    </Transition>

    <!-- Empty state -->
    <div
      v-if="!job && !isLoading"
      class="text-center py-20 space-y-3 opacity-40"
    >
      <div class="text-5xl font-serif italic text-terminal-subtle">∅</div>
      <p class="text-xs text-terminal-dim tracking-widest uppercase">
        no review in progress
      </p>
    </div>
  </main>
</template>

<style scoped>
.panel-enter-active {
  transition: all 0.35s ease-out;
}
.panel-enter-from {
  opacity: 0;
  transform: translateY(12px);
}
.panel-leave-active {
  transition: all 0.2s ease-in;
}
.panel-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.expand-enter-active {
  transition: all 0.25s ease-out;
  overflow: hidden;
}
.expand-enter-from {
  opacity: 0;
  max-height: 0;
}
.expand-enter-to {
  opacity: 1;
  max-height: 9999px;
}
.expand-leave-active {
  transition: all 0.15s ease-in;
  overflow: hidden;
}
.expand-leave-to {
  opacity: 0;
  max-height: 0;
}
</style>
