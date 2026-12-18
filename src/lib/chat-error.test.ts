import { describe, expect, it } from 'vitest'
import {
  GENERIC_CHAT_ERROR,
  chatErrorMessage,
  frameErrorText,
} from './chat-error'
import { chunksForFrames } from './chat-transport'

describe('chatErrorMessage', () => {
  it("shows the server's wording from an error frame", () => {
    const message = 'The chat agent could not verify your sign-in.'
    const error = new Error(frameErrorText(message))

    expect(chatErrorMessage(error)).toBe(message)
  })

  it('stays generic for an error the server did not word', () => {
    expect(chatErrorMessage(new Error('Failed to fetch'))).toBe(
      GENERIC_CHAT_ERROR,
    )
    expect(chatErrorMessage(undefined)).toBe(GENERIC_CHAT_ERROR)
  })

  it('stays generic when the server sent an empty message', () => {
    expect(chatErrorMessage(new Error(frameErrorText('  ')))).toBe(
      GENERIC_CHAT_ERROR,
    )
  })
})

describe('error frame mapping', () => {
  it("carries the frame's message through to what the chat shows", () => {
    const chunks = chunksForFrames([
      { type: 'thread', thread_id: 't1' },
      { type: 'error', message: 'Upstream chat timeout' },
    ])

    const errorChunk = chunks.find((chunk) => chunk.type === 'error')
    expect(errorChunk).toBeDefined()
    // The SDK builds the Error the UI receives from this text.
    const shown = chatErrorMessage(new Error(errorChunk?.errorText))
    expect(shown).toBe('Upstream chat timeout')
  })
})
