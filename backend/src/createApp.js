import cookieParser from 'cookie-parser'
import express from 'express'
import helmet from 'helmet'
import { notFound } from './lib/errors.js'
import { errorHandler, requireUser, sameOrigin } from './middleware/security.js'
import { attendanceRoutes } from './routes/attendanceRoutes.js'
import { authRoutes } from './routes/authRoutes.js'
import { gateRoutes } from './routes/gateRoutes.js'
import { issuanceRoutes, publicIssuanceRoutes } from './routes/issuanceRoutes.js'
import { schoolRoutes } from './routes/schoolRoutes.js'
import { studentRoutes } from './routes/studentRoutes.js'
import { createAccountService } from './services/accountService.js'
import { createAttendanceService } from './services/attendanceService.js'
import { createDriveChecker } from './services/drivePdf.js'
import { createGateService } from './services/gateService.js'
import { createIssuanceService } from './services/issuanceService.js'
import { createStudentService } from './services/studentService.js'

// Services are passed in so tests can use stand-ins.
export function createApp({ repo, auth, photos, config, clock, checkPdf = createDriveChecker() }, app = express()) {
  const accounts = createAccountService({ repo, auth })
  const students = createStudentService({ repo, photos })
  const gate = createGateService({ repo, photos, clock })
  const attendance = createAttendanceService({ repo, clock })
  const issuances = createIssuanceService({ repo, checkPdf })
  const context = { repo, accounts, students, gate, attendance, issuances, config }

  app.disable('x-powered-by')
  // Behind Vercel, the visitor's address is in a header that Vercel itself sets.
  if (config.behindProxy) app.set('trust proxy', 1)
  app.use(helmet())
  app.use(express.json({ limit: '100kb' }))
  app.use(cookieParser())
  app.use('/api', sameOrigin(config.frontendOrigin))
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })

  app.use('/api/auth', authRoutes(context))
  app.use('/api/public', publicIssuanceRoutes(context))
  app.use('/api', requireUser(repo, config))
  app.use('/api/students', studentRoutes(context))
  app.use('/api/gate', gateRoutes(context))
  app.use('/api', attendanceRoutes(context))
  app.use('/api', issuanceRoutes(context))
  app.use('/api', schoolRoutes(context))
  app.use((req, res, next) => next(notFound()))
  app.use(errorHandler)
  return app
}
