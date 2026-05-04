// app/composables/useReviewJob.ts
import type { ReviewJob, ReviewResult, SSEProgressEvent, JobStatus } from '~/types'
import { useApi } from '../useApi'

export function useReviewJob() {
  const api = useApi()

  const job          = ref<ReviewJob | null>(null)
  const results      = ref<ReviewResult[]>([])
  const isStreaming  = ref(false)
  const error        = ref<string | null>(null)
  let   es: EventSource | null = null

  function reset() {
    job.value     = null
    results.value = []
    error.value   = null
    isStreaming.value = false
    closeStream()
  }

  function closeStream() {
    es?.close()
    es = null
  }

  async function submit(payload: { project_id: string; mr_iid?: string; ref?: string }) {
    reset()
    error.value = null

    const resp = await api.submitReview(payload)
    await startStreaming(resp.job_id)
    return resp.job_id
  }

  async function startStreaming(jobId: number) {
    // Load initial snapshot
    job.value = await api.getJob(jobId)

    const terminal: JobStatus[] = ['done', 'failed']
    if (terminal.includes(job.value.Status)) {
      if (job.value.Status === 'done') {
        results.value = await api.getResults(jobId)
      }
      return
    }

    isStreaming.value = true
    es = api.streamJob(jobId, api.base, api.token())

    es.onmessage = async (ev: MessageEvent) => {
      try {
        const data: SSEProgressEvent = JSON.parse(ev.data)

        // Merge progress into job snapshot
        if (job.value) {
          if (data.current_file)    job.value.CurrentFile    = data.current_file
          if (data.processed_files) job.value.ProcessedFiles = data.processed_files
          if (data.total_files)     job.value.TotalFiles     = data.total_files
          if (data.status)          job.value.Status         = data.status
          if (data.error)           job.value.ErrorMessage   = data.error
        }

        if (data.status === 'done') {
          isStreaming.value = false
          closeStream()
          results.value = await api.getResults(jobId)
        } else if (data.status === 'failed') {
          isStreaming.value = false
          error.value = data.error ?? 'Review job failed'
          closeStream()
        }
      } catch { /* ignore parse errors */ }
    }

    es.onerror = () => {
      // EventSource auto-reconnects; only stop if job is terminal
      if (job.value && ['done', 'failed'].includes(job.value.Status)) {
        isStreaming.value = false
        closeStream()
      }
    }
  }

  async function loadJob(jobId: number) {
    reset()
    await startStreaming(jobId)
  }

  // Grouped results by severity for display
  const resultsByFile = computed(() => {
    const map = new Map<string, ReviewResult[]>()
    for (const r of results.value) {
      const key = r.File || 'unknown'
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(r)
    }
    return map
  })

  const severityCounts = computed(() => ({
    high:   results.value.filter(r => r.Severity === 'high').length,
    medium: results.value.filter(r => r.Severity === 'medium').length,
    low:    results.value.filter(r => r.Severity === 'low').length,
  }))

  const progressPct = computed(() => {
    if (!job.value || job.value.TotalFiles === 0) return 0
    return Math.round((job.value.ProcessedFiles / job.value.TotalFiles) * 100)
  })

  onUnmounted(closeStream)

  return {
    job,
    results,
    isStreaming,
    error,
    submit,
    loadJob,
    reset,
    resultsByFile,
    severityCounts,
    progressPct,
  }
}