import type { GenerateResult, Story, StoryInput, StoryList } from '../types/story'
import { request } from './client'

export const storiesApi = {
  list: (limit?: number) => request<StoryList>(limit ? `/stories?limit=${limit}` : '/stories'),
  get: (id: string) => request<Story>(`/stories/${encodeURIComponent(id)}`),
  create: (body: StoryInput) => request<Story>('/stories', { method: 'POST', body }),
  update: (id: string, body: StoryInput) =>
    request<Story>(`/stories/${encodeURIComponent(id)}`, { method: 'PUT', body }),
  generate: (id: string) => request<GenerateResult>(`/stories/${encodeURIComponent(id)}/generate`, { method: 'POST' }),
  remove: (id: string) => request<{ message: string }>(`/stories/${encodeURIComponent(id)}`, { method: 'DELETE' }),
}
