import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import Button from '../../components/Button.jsx'
import Card from '../../components/Card.jsx'
import DataTable from '../../components/DataTable.jsx'
import Notice from '../../components/Notice.jsx'
import PageTitle from '../../components/PageTitle.jsx'
import Tag from '../../components/Tag.jsx'
import useSubmit from '../../hooks/useSubmit.js'
import { api } from '../../services/api.js'

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`

export default function ImportPage() {
  const inputRef = useRef(null)
  const navigate = useNavigate()
  const [file, setFile] = useState(null)
  const [rows, setRows] = useState(null)
  const { busy, error, submit } = useSubmit()
  const ready = rows?.filter((row) => row.ready).length ?? 0
  const wrong = (rows?.length ?? 0) - ready

  function choose(event) {
    const chosen = event.target.files[0]
    event.target.value = ''
    if (!chosen) return
    setFile(chosen)
    setRows(null)
    submit(async () => setRows((await api.upload('/students/import/check', 'file', chosen)).rows))
  }

  const save = () =>
    submit(async () => {
      const { saved } = await api.upload('/students/import', 'file', file)
      navigate('/registrar/students', { state: { notice: `${plural(saved, 'student')} saved.` } })
    })

  return (
    <>
      <PageTitle title="Import students" note="Check the list before anything is saved">
        <a
          href="/api/students/import/template"
          className="rounded-lg border-2 border-school-navy bg-white px-4.5 py-2 font-semibold text-school-navy hover:bg-school-lavender/60 focus-visible:outline-3 focus-visible:outline-school-gold"
        >
          Download template
        </a>
      </PageTitle>
      {error && <Notice tone="bad">{error.message}</Notice>}
      <Card className="mb-5">
        <div className="rounded-[0.625rem] border-2 border-dashed border-[#a9a3c9] p-6 text-center">
          <p className="mb-3">
            {file ? <b>{file.name}</b> : 'Choose an .xlsx or .csv file, up to 4 MB.'}
            {rows && ` ${plural(rows.length, 'row')} found.`}
          </p>
          <input ref={inputRef} type="file" accept=".xlsx,.csv" aria-label="Student list" onChange={choose} className="hidden" />
          <Button look="plain" busy={busy} onClick={() => inputRef.current.click()}>
            {file ? 'Choose another file' : 'Choose file'}
          </Button>
        </div>
      </Card>
      {rows && (
        <>
          <Notice tone={wrong ? 'bad' : 'good'}>
            {wrong ? `${plural(wrong, 'row')} ${wrong === 1 ? 'needs' : 'need'} fixing and will be skipped. ` : 'All rows are ready. '}
            Nothing has been saved yet.
          </Notice>
          <Card>
            <DataTable
              rows={rows}
              getKey={(row) => row.row}
              columns={[
                { label: 'Row', render: (row) => row.row },
                { label: 'LRN', render: (row) => row.lrn },
                { label: 'Name', render: (row) => row.name },
                { label: 'Grade', render: (row) => row.grade_level },
                {
                  label: 'Result',
                  render: (row) =>
                    row.ready ? (
                      <Tag tone="good">Ready</Tag>
                    ) : (
                      <span className="flex flex-col items-start gap-1">
                        {row.errors.map((message) => (
                          <Tag key={message} tone="bad">
                            {message}
                          </Tag>
                        ))}
                      </span>
                    ),
                },
              ]}
            />
            <div className="mt-4.5 flex flex-wrap gap-2.5">
              {ready > 0 && (
                <Button busy={busy} onClick={save}>
                  Save {plural(ready, 'ready student')}
                </Button>
              )}
              <Button look="plain" to="/registrar/students">
                Cancel
              </Button>
            </div>
          </Card>
        </>
      )}
    </>
  )
}
