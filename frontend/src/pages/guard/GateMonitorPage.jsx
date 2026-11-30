import { useEffect, useRef, useState } from 'react'
import logo from '../../assets/Sjnhs-logo.png'
import Delayed from '../../components/Delayed.jsx'
import GateClock from '../../components/GateClock.jsx'
import GateResult from '../../components/GateResult.jsx'
import Icon from '../../components/Icon.jsx'
import LoadingScreen from '../../components/LoadingScreen.jsx'
import Spinner from '../../components/Spinner.jsx'
import { school } from '../../data/site.js'
import useLogOut from '../../hooks/useLogOut.js'
import useScanner from '../../hooks/useScanner.js'
import { api } from '../../services/api.js'

const SHOW_MS = 5000
const NO_ANSWER_MS = 10000

function Waiting() {
  return (
    <div>
      <Icon name="qr" className="mx-auto mb-6 size-32 text-school-gold sm:size-[9.375rem]" />
      <h1 className="font-heading text-[2.375rem] leading-tight font-extrabold sm:text-6xl">Scan your school ID</h1>
      <p className="mt-3.5 text-xl sm:text-2xl">Hold the QR code in front of the scanner</p>
    </div>
  )
}

// Shows a scanned student for 5 seconds, then removes their information for privacy.
export default function GateMonitorPage() {
  const [view, setView] = useState(null)
  const [checking, setChecking] = useState(false)
  const latest = useRef(0)
  const { busy: loggingOut, error: logOutError, logOut } = useLogOut()

  useEffect(() => {
    if (!view) return undefined
    const timer = setTimeout(() => setView(null), SHOW_MS)
    return () => clearTimeout(timer)
  }, [view])

  useScanner(async (code) => {
    latest.current += 1
    const number = latest.current
    setView(null)
    setChecking(true)
    let result
    try {
      result = await api.post('/gate/scan', { code: code.slice(0, 200) }, AbortSignal.timeout(NO_ANSWER_MS))
    } catch (error) {
      if (error.status === 401) return
      result = { result: 'error', message: error.status === 409 ? error.message : 'No connection. Please scan again.' }
    }
    // A slower answer for an earlier student must not cover the newest one.
    if (number !== latest.current) return
    setChecking(false)
    setView({ ...result, number })
  })

  return (
    <div className="flex min-h-screen flex-col border-b-8 border-school-gold bg-linear-to-br from-school-navy to-school-violet font-sans text-white">
      {loggingOut && <LoadingScreen message="Logging out…" />}
      <header className="flex flex-wrap items-center gap-3.5 border-b border-white/20 px-4 py-3 sm:px-7 sm:py-4">
        <img src={logo} alt="" width="1060" height="1081" className="h-15 w-auto rounded-full bg-white p-0.5" />
        <p className="font-condensed text-xl leading-tight font-semibold uppercase sm:text-2xl">
          {school.name}
          <span className="block font-sans text-[0.9375rem] font-medium normal-case">Gate attendance</span>
        </p>
        <GateClock />
        <button
          type="button"
          onClick={logOut}
          className="cursor-pointer rounded-lg border border-white/60 px-3 py-1 text-sm font-semibold hover:bg-white/10 focus-visible:outline-3 focus-visible:outline-school-gold"
        >
          Log out
        </button>
      </header>
      {logOutError && (
        <p role="alert" className="bg-red-100 px-7 py-3 text-[#1a1040]">
          You are still logged in. {logOutError.message}
        </p>
      )}
      <main aria-live="polite" className="flex flex-1 items-center justify-center p-4 text-center sm:p-6">
        {checking ? (
          <Delayed fallback={<Waiting />}>
            <p className="flex items-center gap-4 font-heading text-4xl font-extrabold">
              <Spinner className="size-11 border-5" />
              Checking…
            </p>
          </Delayed>
        ) : view ? (
          <GateResult key={view.number} view={view} />
        ) : (
          <Waiting />
        )}
      </main>
    </div>
  )
}
