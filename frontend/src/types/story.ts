export interface Story {
  cover_url?: string | null
  cover_preview_url?: string | null
  id: string
  title: string
  topic: string
  age_group: string
  age_group_label: string
  learning_objectives: string[]
  notes: string | null
  status: string
  created_at: string
  updated_at: string
}

export interface StoryList {
  items: Story[]
  total: number
}

export interface StoryInput {
  title: string
  topic: string
  age_group: string
  learning_objectives: string[]
  notes: string | null
}

export interface GenerationError {
  stage: string | null
  code: string | null
  message: string | null
  retryable: boolean
}

export interface GenerationJob {
  id: string
  status: string // queued | dispatched | running | completed | failed | cancelled
  current_stage: string | null
  stages_completed: number
  stages_total: number
  message: string | null
  error: GenerationError | null
}

export interface GenerateResult {
  job: GenerationJob
  already_active: boolean
}
