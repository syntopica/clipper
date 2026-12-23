import type { ClipState } from './clip-state'

export type ClipStatus = {
  state: ClipState
  clipUrl: string | null
  capturedAt: string | null
}
