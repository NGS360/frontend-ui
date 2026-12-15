import { toast } from 'sonner'
import { ApiError } from './api-error'
import { classifyError, toastApiError } from './error-utils'

/**
 * Show why a samplesheet upload failed.
 *
 * The API rejects an invalid samplesheet with a 422 whose `detail` names the
 * problem (e.g. two samples sharing an index combination). That message is
 * what the user needs to fix the file, so it stays on screen until dismissed
 * instead of timing out like an ordinary toast. Any other failure gets the
 * standard API error toast.
 */
export function toastSamplesheetUploadError(error: unknown): void {
  if (error instanceof ApiError && error.status === 422) {
    const { detail } = classifyError(error)
    if (detail) {
      toast.error('Samplesheet rejected', {
        description: detail,
        duration: Infinity,
        closeButton: true,
      })
      return
    }
  }
  toastApiError(error, 'Failed to upload samplesheet')
}
