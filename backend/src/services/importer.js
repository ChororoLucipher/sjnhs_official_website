import { readSheet } from 'read-excel-file/node'
import { badRequest } from '../lib/errors.js'
import { gradeLevel, studentFields } from '../lib/schemas.js'

const MAX_ROWS = 1000
const columns = {
  lrn: 'lrn',
  'last name': 'last_name',
  'first name': 'first_name',
  'middle name': 'middle_name',
  suffix: 'suffix',
  sex: 'sex',
  birthdate: 'birthdate',
  'house no. / street': 'house_street',
  barangay: 'barangay',
  municipality: 'municipality',
  province: 'province',
  'guardian name': 'guardian_name',
  'guardian contact': 'guardian_contact',
  'grade level': 'grade_level',
}
export const importHeaders = Object.keys(columns)
const importRow = studentFields.extend({ grade_level: gradeLevel })

// Handles quoted values, commas inside quotes and doubled quotes.
export function parseCsv(content) {
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  const source = content.replace(/^﻿/, '')
  for (let i = 0; i < source.length; i += 1) {
    const char = source[i]
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') {
        cell += '"'
        i += 1
      } else if (char === '"') quoted = false
      else cell += char
    } else if (char === '"') quoted = true
    else if (char === ',') {
      row.push(cell)
      cell = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[i + 1] === '\n') i += 1
      rows.push([...row, cell])
      row = []
      cell = ''
    } else cell += char
  }
  if (cell || row.length) rows.push([...row, cell])
  return rows
}

const toText = (value) => {
  if (value === null || value === undefined) return ''
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  return String(value).trim()
}

async function readRows(buffer, filename) {
  if (/\.csv$/i.test(filename)) return parseCsv(buffer.toString('utf8'))
  if (!/\.xlsx$/i.test(filename)) throw badRequest('Choose an .xlsx or .csv file.')
  try {
    return await readSheet(buffer)
  } catch {
    throw badRequest('This Excel file could not be read. Save it again as .xlsx.')
  }
}

// Returns every row with either a ready student or the reasons it cannot be saved.
export async function checkImport(buffer, filename, findExistingLrns) {
  const [header = [], ...body] = await readRows(buffer, filename)
  const keys = header.map((name) => columns[toText(name).toLowerCase()])
  const missing = importHeaders.filter((name) => !keys.includes(columns[name]))
  if (missing.length) throw badRequest(`The file is missing these columns: ${missing.join(', ')}. Use the template.`)

  const rows = body
    .map((cells, index) => ({
      row: index + 2,
      data: Object.fromEntries(keys.map((key, i) => [key, toText(cells[i])]).filter(([key]) => key)),
    }))
    .filter(({ data }) => Object.values(data).some(Boolean))
  if (!rows.length) throw badRequest('The file has no students.')
  if (rows.length > MAX_ROWS) throw badRequest(`Import up to ${MAX_ROWS} students at a time.`)

  // Excel may store these as numbers, which drops the zero at the start of a mobile number.
  for (const { data } of rows) {
    data.grade_level = data.grade_level.replace(/^grade\s*/i, '')
    if (/^9\d{9}$/.test(data.guardian_contact)) data.guardian_contact = `0${data.guardian_contact}`
  }

  const existing = new Set(await findExistingLrns([...new Set(rows.map(({ data }) => data.lrn).filter((l) => /^\d{12}$/.test(l)))]))
  const seen = new Set()
  return rows.map(({ row, data }) => {
    const parsed = importRow.safeParse(data)
    const errors = parsed.success ? [] : parsed.error.issues.map((issue) => {
      const label = importHeaders.find((name) => columns[name] === issue.path[0]) ?? ''
      return issue.path[0] === 'lrn' ? issue.message : `${label}: ${issue.message}`
    })
    if (existing.has(data.lrn)) errors.push('LRN already exists.')
    else if (data.lrn && seen.has(data.lrn)) errors.push('LRN appears twice in this file.')
    seen.add(data.lrn)
    return {
      row,
      lrn: data.lrn,
      name: [data.last_name, data.first_name].filter(Boolean).join(', '),
      grade_level: data.grade_level,
      errors,
      student: errors.length ? null : parsed.data,
    }
  })
}
