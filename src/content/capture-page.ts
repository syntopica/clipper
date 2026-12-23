import { buildCapturedPayload } from './build-captured-payload'
import { sendToBackground } from './send-to-background'

void buildCapturedPayload(document, window, location.href).then(
  async (payload) => sendToBackground(payload),
  async (error: unknown) =>
    sendToBackground({
      type: 'clip-failed',
      reason: error instanceof Error ? error.message : String(error),
    }),
)
