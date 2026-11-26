
import { useState } from 'react'
import Papa from 'papaparse'
import {
  BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'
import { useAuthProfileReady } from 'deepspace'
import { Link } from 'react-router-dom'
import {
  Upload, Database, BarChart3,
  Sparkles, FileText, FolderOpen
} from 'lucide-react'

type DataRow = Record<string, string>

const sampleData: DataRow[] = [
  { Month: 'January', Revenue: '5200', Expenses: '3100' },
  { Month: 'February', Revenue: '6100', Expenses: '3500' },
  { Month: 'March', Revenue: '7400', Expenses: '4200' },
  { Month: 'April', Revenue: '8200', Expenses: '4600' },
  { Month: 'May', Revenue: '9700', Expenses: '5100' },
  { Month: 'June', Revenue: '11650', Expenses: '5800' },
]

export default function HomePage() {
  const { isSignedIn, user } = useAuthProfileReady({
    requireUser: true
  })

  const [rows, setRows] = useState<DataRow[]>(sampleData)
  const [fileName, setFileName] = useState('sample_sales.csv')
  const [selectedColumn, setSelectedColumn] = useState('Revenue')
  const [error, setError] = useState('')

  const columns = Object.keys(rows[0] ?? {})

  const numericColumns = columns.filter(column => {
    const values = rows
      .map(row => row[column])
      .filter(value => value?.trim())

    return values.length > 0 &&
      values.every(value => Number.isFinite(Number(value)))
  })

  const values = rows
    .map(row => row[selectedColumn])
    .filter(value => value?.trim())
    .map(Number)
    .filter(Number.isFinite)

  const total = values.reduce((sum, value) => sum + value, 0)
  const average = values.length ? total / values.length : 0

  const missing = rows.reduce(
    (count, row) =>
      count + columns.filter(column => !row[column]?.trim()).length,
    0
  )

  const chartData = rows.slice(0, 30).map((row, index) => ({
    name: row[columns[0]] || `Row ${index + 1}`,
    value: row[selectedColumn]?.trim()
      ? Number(row[selectedColumn])
      : null
  }))

  function handleUpload(file: File) {
    setError('')

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Please select a CSV file.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Please select a file smaller than 5 MB.')
      return
    }

    Papa.parse<DataRow>(file, {
      header: true,
      skipEmptyLines: 'greedy',

      complete: result => {
        if (result.errors.length || !result.data.length) {
          setError('Invalid or empty CSV file.')
          return
        }

        const fields = result.meta.fields ?? []

        const numeric = fields.find(field => {
          const entries = result.data
            .map(row => row[field])
            .filter(value => value?.trim())

          return entries.length > 0 &&
            entries.every(value => Number.isFinite(Number(value)))
        })

        setRows(result.data)
        setFileName(file.name)
        setSelectedColumn(numeric ?? '')
      },

      error: () => {
        setError('Unable to read this file.')
      }
    })
  }

  const stats = [
    { label: 'Total rows', value: rows.length.toLocaleString() },
    { label: 'Columns', value: columns.length },
    { label: 'Missing values', value: missing },
    {
      label: 'Average',
      value: selectedColumn
        ? average.toLocaleString(undefined, {
            maximumFractionDigits: 2
          })
        : 'N/A'
    }
  ]

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="mx-auto max-w-7xl space-y-6">

        <header>
          <div className="flex items-center gap-3">
            <BarChart3 className="text-indigo-400" size={36} />
            <h1 className="text-4xl font-bold">DataLens</h1>
          </div>

          <p className="mt-2 text-slate-400">
            Turn raw data into meaningful insights.
          </p>

          {isSignedIn && user && (
            <p className="mt-2 text-sm text-indigo-300">
              Welcome, {user.name ?? user.email}
            </p>
          )}
        </header>

        <section className="grid gap-3 sm:grid-cols-3">
          <Link to="/file-manager"
            className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4 hover:border-indigo-500">
            <FolderOpen className="text-indigo-400" />
            Dataset storage
          </Link>

          <Link to="/assistant"
            className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4 hover:border-indigo-500">
            <Sparkles className="text-indigo-400" />
            AI Assistant
          </Link>

          <Link to="/documents"
            className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4 hover:border-indigo-500">
            <FileText className="text-indigo-400" />
            Collaborative reports
          </Link>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <div className="flex items-center gap-3">
            <Database className="text-indigo-400" />
            <h2 className="text-xl font-semibold">Your dataset</h2>
          </div>

          <p className="my-3 text-slate-400">{fileName}</p>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 font-medium hover:bg-indigo-500">
            <Upload size={18} />
            Upload CSV
            <input
              type="file"
              accept=".csv"
              className="hidden"
              onChange={event => {
                const file = event.target.files?.[0]
                if (file) handleUpload(file)
                event.target.value = ''
              }}
            />
          </label>

          {error && (
            <p role="alert" className="mt-3 text-red-400">
              {error}
            </p>
          )}

          <p className="mt-3 text-xs text-slate-400">
            CSV files up to 5 MB. Dashboard analysis runs locally
            in your browser.
          </p>
        </section>

        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map(stat => (
            <div key={stat.label}
              className="rounded-xl border border-slate-800 bg-slate-900 p-5">
              <p className="text-sm text-slate-400">{stat.label}</p>
              <p className="mt-2 text-3xl font-bold">{stat.value}</p>
            </div>
          ))}
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-xl font-semibold">Data visualization</h2>

            <select
              aria-label="Numeric column"
              value={selectedColumn}
              onChange={event => setSelectedColumn(event.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-800 p-2"
            >
              {!numericColumns.length && (
                <option value="">No numeric columns</option>
              )}
              {numericColumns.map(column => (
                <option key={column} value={column}>{column}</option>
              ))}
            </select>
          </div>

          {selectedColumn ? (
            <>
              <p className="mb-4 text-sm text-slate-400">
                Total: {total.toLocaleString()} · First 30 rows
              </p>

              <ResponsiveContainer width="100%" height={320}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="name" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      border: '1px solid #475569',
                      color: '#fff'
                    }}
                  />
                  <Bar
                    dataKey="value"
                    name={selectedColumn}
                    fill="#818cf8"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </>
          ) : (
            <p className="text-slate-400">
              Upload a dataset containing numeric values to create a chart.
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="mb-4 text-xl font-semibold">Dataset preview</h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-700">
                  {columns.map(column => (
                    <th key={column} className="p-3 text-slate-400">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {rows.slice(0, 10).map((row, index) => (
                  <tr key={index} className="border-b border-slate-800">
                    {columns.map(column => (
                      <td key={column} className="p-3">
                        {row[column] || '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-4 text-sm text-slate-400">
            Showing {Math.min(rows.length, 10)} of {rows.length} rows
          </p>
        </section>

      </div>
    </main>
  )
}
