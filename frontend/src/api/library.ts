import type { Experience, HistoryList } from '../types/library'
import { request } from './client'

export const libraryApi = {
  /** The signed-in user's stories that were sent for generation, newest first. */
  history: (limit: number, offset = 0) => request<HistoryList>(`/history?limit=${limit}&offset=${offset}`),
  /** Everything the three-step experience needs (read from the database/disk; n8n is not involved). */
  experience: (storyId: string) => request<Experience>(`/stories/${encodeURIComponent(storyId)}/experience`),
}
