import type { Story } from './story'

export interface MediaRef {
  index: number
  url: string
  content_type: string
  size_bytes: number
}

export interface VideoRef {
  url: string
  download_url: string
  content_type: string
  size_bytes: number
}

export interface StoryAssets {
  cover: MediaRef | null
  scene_images: MediaRef[]
  intro_pages: MediaRef[] // kept in the video/archive, never shown in the recap
  comic_pages: MediaRef[] // the real story pages, reading order
  video: VideoRef | null
  pdf_url: string | null
}

export type QuizActivity =
  | { kind: 'choice'; prompt: string; feedback: string; options: string[]; answer_index: number }
  | { kind: 'branch'; mode: 'practice' | 'transfer'; prompt: string; feedback: string; options: string[];
      answer_index: number; setup: string; hint: string; consequences: string[]; scene_number?: number }
  | { kind: 'recall' | 'reflect'; prompt: string; feedback: string }

/** Story text reported by n8n; every key is optional and may be missing. */
export interface StoryContent {
  curiosity_question?: string
  final_answer?: string
  key_facts?: string[]
  learning_objectives?: string[]
  characters?: { name: string; role?: string; description?: string }[]
  quiz?: { version: 1; activities: QuizActivity[] }
}

export interface Experience {
  story: Story
  completed_at: string | null
  cover_preview_url?: string | null
  curious_image_url: string | null
  content: StoryContent | null
  warnings: string[]
  assets: StoryAssets
}

export interface HistoryItem {
  story: Story
  completed_at: string | null
  cover_preview_url?: string | null
  cover_url: string | null
  has_video: boolean
  page_count: number
}

export interface HistoryList {
  items: HistoryItem[]
  total: number
}
