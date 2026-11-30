import Button from './Button.jsx'
import Delayed from './Delayed.jsx'
import Notice from './Notice.jsx'
import Spinner from './Spinner.jsx'

// Shows loading and error states, then the page once its data is ready.
// When ready data is fetched again, the page stays in place with a small "Updating" label.
export default function LoadState({ load, children }) {
  if (load.loading && !load.data) {
    return (
      <Delayed>
        <div role="status" className="flex items-center justify-center gap-3 py-12 font-semibold text-school-navy">
          <Spinner className="size-8 border-4" />
          Loading…
        </div>
      </Delayed>
    )
  }
  if (load.error) {
    return (
      <Notice tone="bad">
        <p>{load.error.message}</p>
        <Button look="plain" size="small" className="mt-2" onClick={load.reload}>
          Try again
        </Button>
      </Notice>
    )
  }
  return (
    <>
      {load.loading && (
        <Delayed>
          <p
            role="status"
            className="fixed right-5 bottom-5 z-40 flex items-center gap-2.5 rounded-full bg-school-navy px-4.5 py-2.5 font-semibold text-white shadow-lg print:hidden"
          >
            <Spinner />
            Updating…
          </p>
        </Delayed>
      )}
      {children(load.data)}
    </>
  )
}
