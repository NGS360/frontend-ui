import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from './api-error'
import { toastSamplesheetUploadError } from './samplesheet-upload'

const toastError = vi.hoisted(() => vi.fn())
vi.mock('sonner', () => ({ toast: { error: toastError } }))

const URL = 'https://api.example.org/api/v1/runs/RUN_1/samplesheet'

function apiError(status: number, body: unknown) {
  return new ApiError(status, '', body, 'POST', URL)
}

describe('toastSamplesheetUploadError', () => {
  beforeEach(() => {
    toastError.mockReset()
  })

  it('keeps the rejection reason on screen until dismissed', () => {
    const detail =
      'Invalid samplesheet: Sample index combination for Sample_2 has already been added on this lane or flowcell: Sample_1. The file was not saved.'

    toastSamplesheetUploadError(apiError(422, { detail }))

    expect(toastError).toHaveBeenCalledTimes(1)
    expect(toastError).toHaveBeenCalledWith('Samplesheet rejected', {
      description: detail,
      duration: Infinity,
      closeButton: true,
    })
  })

  it('falls back to the standard toast when a 422 carries no detail', () => {
    toastSamplesheetUploadError(apiError(422, {}))

    expect(toastError).toHaveBeenCalledTimes(1)
    expect(toastError).toHaveBeenCalledWith('Failed to upload samplesheet')
  })

  it('shows the server message for other client errors', () => {
    toastSamplesheetUploadError(
      apiError(400, { detail: 'Run folder URI is not set. Cannot upload samplesheet.' }),
    )

    expect(toastError).toHaveBeenCalledWith(
      'Run folder URI is not set. Cannot upload samplesheet.',
    )
  })

  it('does not expose server error detail', () => {
    toastSamplesheetUploadError(apiError(500, { detail: 'boom' }))

    expect(toastError).toHaveBeenCalledTimes(1)
    const [title, options] = toastError.mock.calls[0]
    expect(title).toBe('Our servers ran into a problem')
    expect(options.description).not.toContain('boom')
  })
})
