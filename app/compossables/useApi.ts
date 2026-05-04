// app/composables/useApi.ts
import type { ReviewJob, ReviewResult, SubmitReviewPayload, Project } from '~/types'

export function useApi() {
  const config = useRuntimeConfig()
  const base   = config.public.apiBase

  const token = () => {
    if (import.meta.client) return localStorage.getItem('token') ?? ''
    return ''
  }

  async function apiFetch<T>(path: string, opts: RequestInit = {}): Promise<T> {
    const res = await fetch(`${base}${path}`, {
      ...opts,
      headers: {
        'Content-Type': 'application/json',
        Authorization:  `Bearer ${token()}`,
        ...(opts.headers ?? {}),
      },
    })
    if (!res.ok) {
      const text = await res.text().catch(() => res.statusText)
      throw new Error(`${res.status}: ${text}`)
    }
    return res.json() as Promise<T>
  }

  // ── Review ───────────────────────────────────
  function submitReview(payload: SubmitReviewPayload) {
    return apiFetch<{ job_id: number; status: string; message: string }>('/review', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  // ── Jobs ─────────────────────────────────────
  function getJob(id: number) {
    return apiFetch<ReviewJob>(`/jobs/${id}`)
  }

  function getResults(jobId: number) {
    return apiFetch<ReviewResult[]>(`/jobs/${jobId}/results`)
  }

  function listJobs() {
    return apiFetch<ReviewJob[]>('/jobs')
  }

  function streamJob(jobId: number, base_: string, token_: string): EventSource {
    const url = `${base_}/jobs/${jobId}/stream?token=${encodeURIComponent(token_)}`
    return new EventSource(url)
  }

  // ── Projects ──────────────────────────────────
  function listProjects() {
    return apiFetch<Project[]>('/projects')
  }

  function rescanArch(projectId: number) {
    return apiFetch<{ message: string }>(`/projects/${projectId}/rescan`, {
      method: 'POST',
    })
  }

  return {
    submitReview,
    getJob, getResults, listJobs, streamJob,
    listProjects, rescanArch,
    base, token,
  }
}