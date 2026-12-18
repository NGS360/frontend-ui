import { beforeAll, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { AiChatMessages } from './messages'
import { frameErrorText } from '@/lib/chat-error'

// jsdom implements neither scrollIntoView nor ResizeObserver; the transcript
// uses both to manage its scroll position.
beforeAll(() => {
  Element.prototype.scrollIntoView = () => {}
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
})

// The error row used to read "Something went wrong." whatever had happened, so
// a user whose sign-in the agent could not verify had nothing to act on.
function renderWithError(error: Error) {
  render(
    <AiChatMessages
      messages={[
        { id: 'm1', role: 'user', parts: [{ type: 'text', text: 'hi' }] },
      ]}
      status="error"
      error={error}
      isLoadingTranscript={false}
      onRetry={() => {}}
      onSuggestion={() => {}}
      centered={false}
    />,
  )
}

describe('AiChatMessages error row', () => {
  it("shows the server's wording for a failed run, with Retry", () => {
    const message =
      'The chat agent could not verify your sign-in. Sign out, sign in again and retry.'

    renderWithError(new Error(frameErrorText(message)))

    expect(screen.getByText(message)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy()
  })

  it('keeps the generic line for an error the server did not word', () => {
    renderWithError(new Error('Failed to fetch'))

    expect(screen.getByText('Something went wrong.')).toBeTruthy()
    expect(screen.queryByText('Failed to fetch')).toBeNull()
  })
})
