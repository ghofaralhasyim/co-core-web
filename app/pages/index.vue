<script setup lang="ts">
import { useApi } from "~/compossables/useApi";
import type { Project, ReviewJob } from "~/types";

const api = useApi();

// ── Data ────────────────────────────────────────
const projects = ref<Project[]>([]);
const loading = ref(false);
const fetchError = ref<string | null>(null);

async function refresh() {
  loading.value = true;
  fetchError.value = null;
  try {
    projects.value = await api.listProjects();
  } catch (e: unknown) {
    fetchError.value =
      e instanceof Error ? e.message : "Failed to load projects";
  } finally {
    loading.value = false;
  }
}

onMounted(refresh);

// ── Rescan ──────────────────────────────────────
const rescanningIds = ref<Set<number>>(new Set());

async function handleRescan(projectId: number) {
  const s = new Set(rescanningIds.value);
  s.add(projectId);
  rescanningIds.value = s;
  try {
    await api.rescanArch(projectId);
    // Optimistically clear the arch fields so UI reflects the pending state
    const p = projects.value.find((p) => p.ID === projectId);
    if (p) {
      p.ArchScanned = false;
      p.ArchContext = "";
      p.ArchScannedAt = null;
    }
  } catch {
    /* ignore */
  } finally {
    const s2 = new Set(rescanningIds.value);
    s2.delete(projectId);
    rescanningIds.value = s2;
  }
}

// ── Job drawer ──────────────────────────────────
const jobDrawer = reactive<{
  open: boolean;
  project: Project | null;
  jobs: ReviewJob[];
  loading: boolean;
}>({
  open: false,
  project: null,
  jobs: [],
  loading: false,
});

async function openJobDrawer(project: Project) {
  jobDrawer.open = true;
  jobDrawer.project = project;
  jobDrawer.jobs = [];
  jobDrawer.loading = true;
  try {
    const all = await api.listJobs();
    jobDrawer.jobs = all.filter((j) => j.ProjectID === project.ID);
  } catch {
    /* ignore */
  } finally {
    jobDrawer.loading = false;
  }
}

function closeJobDrawer() {
  jobDrawer.open = false;
}

// ── Arch drawer ─────────────────────────────────
const archDrawer = reactive<{
  open: boolean;
  project: Project | null;
  rescanning: boolean;
}>({
  open: false,
  project: null,
  rescanning: false,
});

function openArchDrawer(project: Project) {
  archDrawer.open = true;
  archDrawer.project = project;
}

function closeArchDrawer() {
  archDrawer.open = false;
}

async function handleRescanFromArch() {
  if (!archDrawer.project) return;
  archDrawer.rescanning = true;
  try {
    await api.rescanArch(archDrawer.project.ID);
    archDrawer.project.ArchScanned = false;
    archDrawer.project.ArchContext = "";
    archDrawer.project.ArchScannedAt = null;
  } catch {
    /* ignore */
  } finally {
    archDrawer.rescanning = false;
  }
}

// ── Helpers ─────────────────────────────────────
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

function duration(start: string, end: string): string {
  const s = Math.floor(
    (new Date(end).getTime() - new Date(start).getTime()) / 1000,
  );
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${s % 60}s` : `${s}s`;
}

function lastSuccessful(jobs: ReviewJob[]): ReviewJob | undefined {
  return jobs.filter((j) => j.Status === "done" && j.FinishedAt).at(0);
}
</script>

<template>
  <main class="max-w-7xl mx-auto px-6 py-10 space-y-8">
    <!-- ── Page header ── -->
    <div class="animate-fade-up flex items-end justify-between gap-4 flex-wrap">
      <div class="space-y-1">
        <h1 class="text-terminal-bright text-lg tracking-wider">
          <span class="text-terminal-green font-bold">◈</span> Projects
        </h1>
        <p class="text-terminal-subtle text-xs">
          repositories you've reviewed · architecture context · scan history
        </p>
      </div>
      <button
        class="flex items-center gap-2 px-4 py-2.5 border border-terminal-border text-terminal-subtle text-xs tracking-widest uppercase hover:border-terminal-green hover:text-terminal-green transition-all disabled:opacity-30"
        :disabled="loading"
        @click="refresh"
      >
        <span :class="{ 'animate-spin': loading }">⟳</span>
        refresh
      </button>
    </div>

    <!-- ── Error banner ── -->
    <div
      v-if="fetchError"
      class="border border-terminal-red/40 bg-terminal-red/5 px-4 py-3 text-terminal-red text-xs animate-slide-in"
    >
      ✗ {{ fetchError }}
    </div>

    <!-- ── Loading skeleton ── -->
    <div v-if="loading && projects.length === 0" class="space-y-3">
      <div
        v-for="i in 3"
        :key="i"
        class="border border-terminal-border bg-terminal-surface animate-pulse"
      >
        <div class="p-5 space-y-3">
          <div class="h-3 w-1/3 bg-terminal-muted rounded-sm" />
          <div class="h-2 w-1/2 bg-terminal-muted/60 rounded-sm" />
          <div class="h-2 w-1/4 bg-terminal-muted/40 rounded-sm" />
        </div>
      </div>
    </div>

    <!-- ── Projects grid ── -->
    <div v-else-if="projects.length > 0" class="space-y-4">
      <ProjectCard
        v-for="project in projects"
        :key="project.ID"
        :project="project"
        @rescan="handleRescan"
        @view-jobs="openJobDrawer"
        @view-arch="openArchDrawer"
      />
    </div>

    <!-- ── Empty state ── -->
    <div v-else class="text-center py-24 space-y-4 opacity-50">
      <div class="text-6xl font-serif italic text-terminal-subtle">∅</div>
      <p class="text-xs text-terminal-dim tracking-widest uppercase">
        no projects yet
      </p>
      <p class="text-xs text-terminal-dim">
        submit a review from the
        <NuxtLink to="/" class="text-terminal-green hover:underline"
          >review page</NuxtLink
        >
        to register a project
      </p>
    </div>

    <!-- ── Job history drawer ── -->
    <Teleport to="body">
      <Transition name="drawer">
        <div
          v-if="jobDrawer.open"
          class="fixed inset-0 z-50 flex"
          @click.self="closeJobDrawer"
        >
          <!-- Backdrop -->
          <div
            class="absolute inset-0 bg-black/10 backdrop-blur-sm"
            @click="closeJobDrawer"
          />

          <!-- Panel -->
          <div
            class="relative ml-auto w-full max-w-2xl bg-terminal-surface border-l border-terminal-border flex flex-col overflow-hidden h-full"
          >
            <!-- Drawer header -->
            <div
              class="border-b border-terminal-border px-6 py-4 flex items-center justify-between shrink-0"
            >
              <div class="space-y-0.5">
                <div class="flex items-center gap-2">
                  <span
                    class="text-terminal-amber text-xs font-bold tracking-widest uppercase"
                    >// job history</span
                  >
                </div>
                <p class="text-terminal-subtle text-xs truncate max-w-xs">
                  {{ jobDrawer.project?.GitLabID }}
                </p>
              </div>
              <button
                class="text-terminal-dim hover:text-terminal-bright text-lg leading-none transition-colors px-1"
                @click="closeJobDrawer"
              >
                ✕
              </button>
            </div>

            <!-- Jobs list -->
            <div class="flex-1 overflow-y-auto">
              <div v-if="jobDrawer.loading" class="p-6 space-y-3">
                <div
                  v-for="i in 4"
                  :key="i"
                  class="border border-terminal-border p-4 animate-pulse space-y-2"
                >
                  <div class="h-3 w-1/3 bg-terminal-muted rounded-sm" />
                  <div class="h-2 w-1/2 bg-terminal-muted/60 rounded-sm" />
                </div>
              </div>

              <div
                v-else-if="jobDrawer.jobs.length === 0"
                class="p-10 text-center text-terminal-dim text-xs"
              >
                no jobs for this project
              </div>

              <div v-else class="divide-y divide-terminal-border">
                <div
                  v-for="job in jobDrawer.jobs"
                  :key="job.ID"
                  class="px-6 py-4 hover:bg-terminal-muted/20 transition-colors group"
                >
                  <div class="flex items-start justify-between gap-4">
                    <!-- Left -->
                    <div class="space-y-1.5 min-w-0">
                      <div class="flex items-center gap-2.5 flex-wrap">
                        <span class="text-terminal-subtle text-xs tabular-nums"
                          >#{{ job.ID }}</span
                        >
                        <StatusBadge :status="job.Status" />
                        <span v-if="job.MRIID" class="text-terminal-dim text-xs"
                          >MR !{{ job.MRIID }}</span
                        >
                        <span
                          v-if="job.SourceBranch"
                          class="text-terminal-dim text-xs truncate max-w-[140px]"
                        >
                          ⎇ {{ job.SourceBranch }}
                        </span>
                      </div>
                      <div
                        class="flex items-center gap-3 text-xs text-terminal-subtle"
                      >
                        <span v-if="job.Ref" class="font-mono">{{
                          job.Ref.slice(0, 10)
                        }}</span>
                        <span v-if="job.TotalFiles">
                          {{ job.ProcessedFiles }}/{{ job.TotalFiles }} files
                        </span>
                        <span v-if="job.StartedAt">{{
                          formatRelative(job.StartedAt)
                        }}</span>
                      </div>
                      <div
                        v-if="job.ErrorMessage"
                        class="text-terminal-red text-xs truncate max-w-xs"
                      >
                        ✗ {{ job.ErrorMessage }}
                      </div>
                    </div>

                    <!-- Right: actions -->
                    <div class="flex items-center gap-2 shrink-0">
                      <!-- Duration badge -->
                      <span
                        v-if="job.StartedAt && job.FinishedAt"
                        class="text-terminal-subtle text-xs tabular-nums"
                      >
                        {{ duration(job.StartedAt, job.FinishedAt) }}
                      </span>
                      <NuxtLink
                        :to="`/projects?job=${job.ID}`"
                        class="px-3 py-1.5 border border-terminal-border text-terminal-dim text-xs tracking-widest uppercase hover:border-terminal-green hover:text-terminal-green transition-all opacity-0 group-hover:opacity-100"
                      >
                        open →
                      </NuxtLink>
                    </div>
                  </div>

                  <!-- Progress bar for running jobs -->
                  <div
                    v-if="job.Status === 'running' && job.TotalFiles > 0"
                    class="mt-3"
                  >
                    <div class="h-0.5 bg-terminal-muted overflow-hidden">
                      <div
                        class="h-full bg-terminal-amber transition-all duration-500"
                        :style="{
                          width:
                            Math.round(
                              (job.ProcessedFiles / job.TotalFiles) * 100,
                            ) + '%',
                        }"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Drawer footer stats -->
            <div
              v-if="jobDrawer.jobs.length > 0"
              class="border-t border-terminal-border px-6 py-3 shrink-0 flex items-center gap-6 text-xs text-terminal-subtle"
            >
              <span>{{ jobDrawer.jobs.length }} total runs</span>
              <span>
                <span class="text-terminal-green">{{
                  jobDrawer.jobs.filter((j) => j.Status === "done").length
                }}</span>
                done
              </span>
              <span>
                <span class="text-terminal-red">{{
                  jobDrawer.jobs.filter((j) => j.Status === "failed").length
                }}</span>
                failed
              </span>
              <span v-if="lastSuccessful(jobDrawer.jobs)">
                last success
                {{
                  formatRelative(lastSuccessful(jobDrawer.jobs)!.FinishedAt!)
                }}
              </span>
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>

    <!-- ── Arch context drawer ── -->
    <Teleport to="body">
      <Transition name="drawer">
        <div v-if="archDrawer.open" class="fixed inset-0 z-50 flex">
          <div
            class="absolute inset-0 bg-black/10 backdrop-blur-sm"
            @click="closeArchDrawer"
          />

          <div
            class="relative ml-auto w-full max-w-3xl bg-terminal-surface border-l border-terminal-border flex flex-col overflow-hidden h-full"
          >
            <!-- Header -->
            <div
              class="border-b border-terminal-border px-6 py-4 flex items-center justify-between shrink-0"
            >
              <div class="space-y-0.5">
                <div class="flex items-center gap-2">
                  <span
                    class="text-terminal-blue text-xs font-bold tracking-widest uppercase"
                    >// architecture context</span
                  >
                </div>
                <p class="text-terminal-subtle text-xs truncate max-w-xs">
                  {{ archDrawer.project?.GitLabID }}
                </p>
              </div>
              <button
                class="text-terminal-dim hover:text-terminal-bright text-lg leading-none transition-colors px-1"
                @click="closeArchDrawer"
              >
                ✕
              </button>
            </div>

            <!-- Scanned-at banner -->
            <div
              v-if="archDrawer.project?.ArchScannedAt"
              class="border-b border-terminal-border px-6 py-2.5 flex items-center justify-between text-xs shrink-0"
            >
              <span class="text-terminal-subtle">
                scanned
                <span class="text-terminal-text">{{
                  formatRelative(archDrawer.project.ArchScannedAt)
                }}</span>
              </span>
              <button
                class="flex items-center gap-1.5 text-terminal-amber hover:text-terminal-bright tracking-widest uppercase transition-colors"
                :disabled="archDrawer.rescanning"
                @click="handleRescanFromArch"
              >
                <span :class="{ 'animate-spin': archDrawer.rescanning }"
                  >⟳</span
                >
                rescan
              </button>
            </div>

            <!-- Not scanned yet -->
            <div
              v-else
              class="border-b border-terminal-border bg-terminal-amber/5 px-6 py-3 flex items-center gap-3 text-xs shrink-0"
            >
              <span class="text-terminal-amber">⚠</span>
              <span class="text-terminal-text">
                architecture not scanned yet — will scan automatically on next
                review run
              </span>
            </div>

            <!-- Arch context content -->
            <div class="flex-1 overflow-y-auto p-6">
              <div
                v-if="!archDrawer.project?.ArchContext"
                class="text-terminal-dim text-xs py-8 text-center"
              >
                no architecture context available
              </div>
              <pre
                v-else
                class="text-terminal-text text-xs leading-relaxed whitespace-pre-wrap font-mono"
                >{{ archDrawer.project.ArchContext }}</pre
              >
            </div>
          </div>
        </div>
      </Transition>
    </Teleport>
  </main>
</template>

<style scoped>
.drawer-enter-active {
  transition: transform 0.3s cubic-bezier(0.32, 0.72, 0, 1);
}
.drawer-leave-active {
  transition: transform 0.25s cubic-bezier(0.32, 0.72, 0, 1);
}
.drawer-enter-from {
  transform: translateX(100%);
}
.drawer-leave-to {
  transform: translateX(100%);
}
</style>
