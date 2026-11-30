// columns: [{ label, render(row), hideLabel }]
export default function DataTable({ columns, rows, getKey = (row) => row.id, empty = 'Nothing to show yet.' }) {
  if (!rows.length) return <p className="py-4 text-school-lilac">{empty}</p>
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full border-collapse text-[0.9375rem]">
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.label}
                scope="col"
                className="border-b-2 border-school-lavender px-2.5 py-2 text-left text-sm font-semibold whitespace-nowrap text-school-lilac"
              >
                {column.hideLabel ? <span className="sr-only">{column.label}</span> : column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={getKey(row)}>
              {columns.map((column) => (
                <td key={column.label} className="border-b border-school-lavender px-2.5 py-2.5 whitespace-nowrap">
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
