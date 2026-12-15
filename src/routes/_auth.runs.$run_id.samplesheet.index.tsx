import { Link, createFileRoute, getRouteApi } from '@tanstack/react-router'
import { createColumnHelper } from '@tanstack/react-table'
import { useMutation, useQuery, useQueryClient} from '@tanstack/react-query'
import { toast } from 'sonner'
import { useCallback, useState } from 'react'
import type { IlluminaSampleSheetResponseModel as RunSamplesheet } from '@/client/types.gen'
import { ClientDataTable } from '@/components/data-table/data-table'
import { SortableHeader } from '@/components/data-table/sortable-header'
import { CopyableText } from '@/components/copyable-text'
import { FullscreenDropzone } from '@/components/file-upload'
import { NotFoundComponent } from '@/components/samplesheet-not-found-component'
import { getRunSamplesheetOptions, getRunSamplesheetQueryKey, postRunSamplesheetMutation } from '@/client/@tanstack/react-query.gen'
import { ErrorState } from '@/components/error-state'
import { FullscreenSpinner } from '@/components/spinner'
import { classifyError } from '@/lib/error-utils'
import { ApiError } from '@/lib/api-error'
import { toastSamplesheetUploadError } from '@/lib/samplesheet-upload'
import { highlightMatch } from '@/lib/utils'

export const Route = createFileRoute('/_auth/runs/$run_id/samplesheet/')({
  component: RouteComponent,
  pendingComponent: () => <FullscreenSpinner variant='ellipsis' />,
  pendingMs: 200
})

function RouteComponent() {
  // Get route params
  const routeApi = getRouteApi('/_auth/runs/$run_id/samplesheet/')
  const { run_id } = routeApi.useParams()
  const queryClient = useQueryClient();
  
  // Global filter for search
  const [globalFilter, setGlobalFilter] = useState<string>('')
  
  // Use TanStack Query to fetch samplesheet data with custom error handling
  const { data: runInfo, isLoading, error, isError, refetch } = useQuery({
    ...getRunSamplesheetOptions({
      path: {
        run_id: run_id
      }
    }),
    retry: false, // Don't retry on errors to match loader behavior
    throwOnError: false, // Handle errors manually
  })

  // File upload mutation
  const { mutate, isPending } = useMutation({
    ...postRunSamplesheetMutation(),
    onSuccess: () => {
      // Invalidate the query for the run to refresh samplesheet info
      queryClient.invalidateQueries({
        queryKey: getRunSamplesheetQueryKey({
          path: {
            run_id: run_id
          }
        })
      });
      toast.success(`Samplesheet for run ${run_id} uploaded successfully`);
    },
    onError: (uploadError) => {
      console.error(uploadError);
      toastSamplesheetUploadError(uploadError);
    }
  })

  // File upload handler (moved to top to avoid hook order issues)
  const onDrop = useCallback((acceptedFiles: Array<File>) => {
    if (acceptedFiles.length > 0) {
      mutate({
        path: {
          run_id: run_id
        },
        body: {
          file: acceptedFiles[0]
        }
      });
    } else {
      console.error("No files accepted");
    }
  }, [mutate, run_id])

  // Show loading spinner
  if (isLoading || isPending) {
    return <FullscreenSpinner variant='ellipsis' />
  }

  // Show not found component for 204 status or when no data (missing samplesheet is expected)
  if (isError && ((error as any).response?.status === 404 || (error as any).response?.status === 204)) {
    return <NotFoundComponent />
  }

  // The stored samplesheet exists but can't be parsed: the API explains why
  // in a 422, so show that reason under a title that fits this page.
  if (isError && error instanceof ApiError && error.status === 422) {
    return (
      <ErrorState
        error={error}
        friendly={{
          ...classifyError(error),
          title: "This samplesheet can't be displayed",
        }}
        onRetry={() => { void refetch() }}
      />
    )
  }

  // Any other error: surface via ErrorState with retry
  if (isError) {
    return <ErrorState error={error} onRetry={() => { void refetch() }} />
  }

  // Show not found component if no data but no error (edge case)
  if (!runInfo) {
    return <NotFoundComponent />
  }

  // Transform header, reads, and settings 
  // into a list of key, value pairs
  const header = Object.entries(runInfo.Header || {})
  const reads = Object.entries(runInfo.Reads || {})
  const settings = Object.entries(runInfo.Settings || {})

  // Define columns for samplesheet
  type DataRow = NonNullable<RunSamplesheet["Data"]>[number]
  const columnHelper = createColumnHelper<DataRow>()
  const columns = runInfo.DataCols?.map((colName: string) =>
    columnHelper.accessor(colName, {
      header: ({ column }) => <SortableHeader column={column} name={colName} />,
      cell: (info) => {
        const value = info.getValue<string>()
        if (!value) return null;
        return colName === "Sample_Project" ? (
          <CopyableText
            text={value}
            variant='hoverLink'
            asChild={true}
            children={(
              <Link
                to='/projects/$project_id'
                params={{ project_id: value }}
                preload='intent' // backend should prevent invalid projectIds
              >
                {highlightMatch(value, globalFilter)}
              </Link>
            )}
          />
        ) : (
          <CopyableText
            text={value}
            variant='hover'
            children={highlightMatch(value, globalFilter)}
          />
        )
      }
    })
  )

  return (
    <div className='animate-fade-in-up'>
      <FullscreenDropzone 
        subject='a new samplesheet'
        onDrop={onDrop}
      >
        <div className='flex flex-col gap-4'>
          <div className='flex flex-col gap-4 @3xl:grid @3xl:grid-cols-2 '>

            {/* Samplesheet Header */}
            <div className='flex flex-col gap-2 @3xl:row-span-2'>
              <h2 className='text-lg uppercase font-light text-primary'>Header</h2>
              <table>
                <tbody>
                  {header.map(([k, v]) => (
                    <tr key={k} className='border-t'>
                      <td className='p-2 align-top'>{k}</td>
                      <td className='p-2 whitespace-normal break-words break-all'>
                        {/* Reduce button padding to align items top */}
                        {v && (
                          <CopyableText
                            text={String(v)}
                            variant='hoverLight'
                            className='items-start [&>button]:p-[0.25em]'
                          />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Reads */}
            <div className='flex flex-col gap-2'>
              <h2 className='text-lg uppercase font-light text-primary'>Reads</h2>
              <table>
                <tbody>
                  {reads.map(([k, v]) => (
                    <tr key={k} className='border-t'>
                      <td className='p-2 align-top'>{String(v)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Settings */}
            <div className='flex flex-col gap-2'>
              <h2 className='text-lg uppercase font-light text-primary'>Settings</h2>
              <table>
                <tbody>
                  {settings.map(([k, v]) => (
                    <tr key={k} className='border-t'>
                      <td className='p-2 align-top'>{k}</td>
                      <td className='p-2 whitespace-normal break-words break-all'>
                        {/* Reduce button padding to align items top */}
                        {v && (
                          <CopyableText
                            text={String(v)}
                            variant='hoverLight'
                            className='items-start [&>button]:p-[0.25em]'
                          />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Data table */}
          <div className='flex flex-col gap-2'>
            <h2 className='text-lg uppercase font-light text-primary'>Data</h2>
            <div className='mb-15'>
              <ClientDataTable
                data={runInfo.Data ?? []}
                columns={columns ?? []}
                globalFilter={globalFilter}
                onFilterChange={setGlobalFilter}
              />
            </div>
          </div>
        </div>
      </FullscreenDropzone>
    </div>
  )
}
