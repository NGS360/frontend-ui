/**
 * What the chat shows when a turn fails.
 *
 * A failed run reaches the UI as an `Error` from the AI SDK, and so does a
 * dropped connection, a non-200 response, or a frame that fails validation.
 * Only the first carries wording the server wrote for the user (for example,
 * that the agent could not verify their sign-in). The SDK keeps nothing but the
 * text, so the transport tags a server-sent message and this reads the tag
 * back: tagged text is shown as written, anything else gets the generic line.
 */

const FRAME_ERROR_TAG = '[chat-frame] '

export const GENERIC_CHAT_ERROR = 'Something went wrong.'

/** Mark `message` as the server's own wording from an `error` frame. */
export function frameErrorText(message: string): string {
  return `${FRAME_ERROR_TAG}${message}`
}

/** The line to show for a failed turn. */
export function chatErrorMessage(error: Error | undefined): string {
  const text = error?.message ?? ''
  if (!text.startsWith(FRAME_ERROR_TAG)) return GENERIC_CHAT_ERROR
  return text.slice(FRAME_ERROR_TAG.length).trim() || GENERIC_CHAT_ERROR
}
