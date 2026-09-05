import React, { useCallback, useRef, useState } from 'react'
import { AlertCircle, Check, FileText, Loader2, UploadCloud, X } from 'lucide-react'

const formatSize = (bytes) => {
  if (!Number.isFinite(bytes)) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const STATUS = {
  uploading: {
    label: 'Indexing',
    icon: <Loader2 size={13} className="animate-spin" />,
    className: 'bg-brand-soft text-brand',
  },
  ready: {
    label: 'Ready',
    icon: <Check size={13} strokeWidth={2.6} />,
    className: 'bg-success-soft text-success',
  },
  error: {
    label: 'Failed',
    icon: <AlertCircle size={13} />,
    className: 'bg-danger-soft text-danger',
  },
}

export const FileUploadComponent = ({ docs = [], onUpload, onRemove }) => {
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef(null)
  const dragDepth = useRef(0)

  const handleFiles = useCallback(
    (fileList) => {
      if (fileList?.length) onUpload?.(fileList)
    },
    [onUpload],
  )

  const handleDragEnter = (event) => {
    event.preventDefault()
    dragDepth.current += 1
    setIsDragging(true)
  }

  const handleDragLeave = (event) => {
    event.preventDefault()
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) setIsDragging(false)
  }

  const handleDrop = (event) => {
    event.preventDefault()
    dragDepth.current = 0
    setIsDragging(false)
    handleFiles(event.dataTransfer.files)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="px-5 pt-5">
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              inputRef.current?.click()
            }
          }}
          onDragEnter={handleDragEnter}
          onDragOver={(event) => event.preventDefault()}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`group relative flex cursor-pointer flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl border border-dashed px-5 py-8 text-center transition duration-200 ${
            isDragging
              ? 'border-brand bg-brand-soft'
              : 'border-line-strong bg-sunken hover:border-brand/60 hover:bg-brand-soft/50'
          }`}
        >
          <span
            className={`grid h-11 w-11 place-items-center rounded-xl border transition ${
              isDragging
                ? 'border-brand/30 bg-surface text-brand'
                : 'border-line bg-surface text-ink-muted group-hover:text-brand'
            }`}
          >
            <UploadCloud size={20} />
          </span>

          <span className="space-y-1">
            <span className="block text-sm font-medium text-ink">
              {isDragging ? 'Drop to upload' : 'Drop a PDF here'}
            </span>
            <span className="block text-xs text-ink-subtle">
              or <span className="font-medium text-brand">browse your files</span>
            </span>
          </span>

          <input
            ref={inputRef}
            type="file"
            accept="application/pdf"
            multiple
            className="sr-only"
            onChange={(event) => {
              handleFiles(event.target.files)
              event.target.value = ''
            }}
          />
        </div>
      </div>

      <div className="mt-6 flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-between px-5 pb-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
            Documents
          </h3>
          {docs.length > 0 && (
            <span className="rounded-full bg-sunken px-2 py-0.5 text-[11px] font-medium text-ink-muted">
              {docs.length}
            </span>
          )}
        </div>

        <div className="scroll-slim min-h-0 flex-1 overflow-y-auto px-5 pb-5">
          {docs.length === 0 ? (
            <p className="rounded-xl border border-line bg-sunken/60 px-3.5 py-3 text-xs leading-relaxed text-ink-subtle">
              Nothing uploaded yet. Add a PDF and DocMaster will index it so you can ask
              questions about its contents.
            </p>
          ) : (
            <ul className="space-y-2">
              {docs.map((doc) => {
                const status = STATUS[doc.status] ?? STATUS.uploading

                return (
                  <li
                    key={doc.id}
                    className="animate-rise group relative overflow-hidden rounded-xl border border-line bg-surface p-3 shadow-soft transition hover:border-line-strong"
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
                        <FileText size={15} />
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium leading-tight text-ink">
                          {doc.name}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10.5px] font-medium ${status.className}`}
                          >
                            {status.icon}
                            {status.label}
                          </span>
                          <span className="text-[11px] text-ink-subtle">
                            {formatSize(doc.size)}
                          </span>
                        </div>
                        {doc.status === 'error' && doc.error && (
                          <p className="mt-1.5 text-[11px] leading-snug text-danger">
                            {doc.error}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemove?.(doc.id)}
                        aria-label={`Remove ${doc.name}`}
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-ink-subtle opacity-0 transition hover:bg-sunken hover:text-ink focus-visible:opacity-100 group-hover:opacity-100"
                      >
                        <X size={14} />
                      </button>
                    </div>

                    {doc.status === 'uploading' && (
                      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 overflow-hidden bg-brand-soft">
                        <span className="animate-sweep block h-full w-1/3 rounded-full bg-brand" />
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
