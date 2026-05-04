export interface APIResponse<T> {
    message: string;
    data: T;
}

export interface APICacheEntry<T> {
    data: T ;
    fetchedAt: number;
};

// app/types/index.ts

export type JobStatus = 'queued' | 'running' | 'done' | 'failed'
export type Severity  = 'low' | 'medium' | 'high'

export interface ReviewJob {
  ID:             number
  CreatedAt:      string
  UpdatedAt:      string
  UserID:         number
  ProjectID:      number
  Status:         JobStatus
  MRIID:          string
  Ref:            string
  SourceBranch:   string
  TotalFiles:     number
  ProcessedFiles: number
  CurrentFile:    string
  ErrorMessage:   string
  StartedAt:      string | null
  FinishedAt:     string | null
}

export interface ReviewResult {
  ID:          number
  CreatedAt:   string
  JobID:       number
  File:        string
  Line:        number
  Issue:       string
  Severity:    Severity
  Agent:       string
  Confidence:  number
  Suggestion:  string
  CodeSnippet: string
}

export interface SSEProgressEvent {
  status:          JobStatus
  job_id:          number
  current_file?:   string
  processed_files?: number
  total_files?:    number
  error?:          string
}

export interface SubmitReviewPayload {
  project_id: string
  mr_iid?:    string
  ref?:       string
}

export interface Project {
  ID:            number
  CreatedAt:     string
  UpdatedAt:     string
  UserID:        number
  GitLabID:      string
  Name:          string
  CloneURL:      string
  LocalPath:     string
  ArchScanned:   boolean
  ArchScannedAt: string | null
  ArchContext:   string
  ReviewJobs?:   ReviewJob[]
}