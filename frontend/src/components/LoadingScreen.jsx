import logo from '../assets/Sjnhs-logo.png'
import Delayed from './Delayed.jsx'

// Covers the window when logging in, logging out or checking the session takes a while.
export default function LoadingScreen({ message = 'Loading…' }) {
  return (
    <Delayed>
      <div
        role="status"
        className="fixed inset-0 z-50 flex cursor-wait flex-col items-center justify-center gap-5 bg-school-mist/95 font-sans text-school-navy print:hidden"
      >
        <span className="relative flex size-32 items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute inset-0 animate-spin rounded-full border-4 border-school-lavender border-t-school-gold border-r-school-navy motion-reduce:animate-pulse"
          />
          <img src={logo} alt="" width="1060" height="1081" className="h-24 w-auto" />
        </span>
        <p className="text-lg font-semibold">{message}</p>
      </div>
    </Delayed>
  )
}
