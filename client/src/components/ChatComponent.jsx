import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AlertCircle, ArrowUp, Check, Copy, Sparkles } from 'lucide-react'

import { BrandMark } from './BrandMark'

const SUGGESTIONS = [
  'Summarize this document in five bullet points.',
  'What are the key dates and deadlines?',
  'List every action item mentioned.',
  'Explain the main argument in plain language.',
]

const formatTime = (at) =>
  new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

/* -------------------------------------------------------------------------- */

const CopyButton = ({ text }) => {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return undefined
    const timer = setTimeout(() => setCopied(false), 1600)
    return () => clearTimeout(timer)
  }, [copied])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      // Clipboard access can be blocked — silently skip the confirmation.
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? 'Copied' : 'Copy message'}
      className="grid h-7 w-7 place-items-center rounded-md text-ink-subtle opacity-0 transition hover:bg-sunken hover:text-ink focus-visible:opacity-100 group-hover:opacity-100"
    >
      {copied ? <Check size={13} className="text-success" /> : <Copy size={13} />}
    </button>
  )
}

const TypingIndicator = () => (
  <div className="animate-rise flex items-end gap-3">
    <BrandMark size="sm" />
    <div className="flex h-9 items-center gap-1.5 rounded-2xl rounded-bl-md border border-line bg-surface px-4 shadow-soft">
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          className="animate-blink h-1.5 w-1.5 rounded-full bg-ink-muted"
          style={{ animationDelay: `${index * 0.16}s` }}
        />
      ))}
    </div>
  </div>
)

const Message = ({ message }) => {
  const isUser = message.role === 'user'

  if (isUser) {
    return (
      <div className="animate-rise flex justify-end">
        <div className="max-w-[min(46rem,85%)]">
          <div className="rounded-2xl rounded-br-md bg-brand px-4 py-2.5 text-[14px] leading-relaxed text-brand-ink shadow-lift">
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          </div>
          <p className="mt-1 pr-1 text-right text-[11px] text-ink-subtle">
            {formatTime(message.at)}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="animate-rise group flex items-start gap-3">
      <BrandMark size="sm" className="mt-0.5" />
      <div className="min-w-0 max-w-[min(46rem,85%)]">
        <div
          className={`rounded-2xl rounded-bl-md border px-4 py-3 text-[14px] leading-relaxed shadow-soft ${
            message.isError
              ? 'border-danger/30 bg-danger-soft text-ink'
              : 'border-line bg-surface text-ink'
          }`}
        >
          {message.isError && (
            <p className="mb-1.5 flex items-center gap-1.5 text-[12px] font-medium text-danger">
              <AlertCircle size={13} />
              Request failed
            </p>
          )}
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
        <div className="mt-1 flex items-center gap-1 pl-1">
          <span className="text-[11px] text-ink-subtle">{formatTime(message.at)}</span>
          <CopyButton text={message.content} />
        </div>
      </div>
    </div>
  )
}

const EmptyState = ({ hasDocs, onPick }) => (
  <div className="aurora flex h-full flex-col items-center justify-center px-6 py-10 text-center">
    <BrandMark size="lg" />

    <h2 className="mt-6 text-2xl font-semibold tracking-tight sm:text-[28px]">
      Ask your documents anything
    </h2>
    <p className="mt-2.5 max-w-md text-[14px] leading-relaxed text-ink-muted">
      {hasDocs
        ? 'Your documents are indexed and ready. Ask a question and DocMaster will answer from what it found inside them.'
        : 'Upload a PDF from the sidebar to get started, then ask questions and get answers grounded in its contents.'}
    </p>

    <div className="mt-8 grid w-full max-w-2xl gap-2.5 sm:grid-cols-2">
      {SUGGESTIONS.map((suggestion) => (
        <button
          key={suggestion}
          type="button"
          onClick={() => onPick(suggestion)}
          className="group flex items-start gap-2.5 rounded-xl border border-line bg-surface/80 px-3.5 py-3 text-left text-[13px] leading-snug text-ink-muted shadow-soft backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-brand/40 hover:text-ink hover:shadow-lift"
        >
          <Sparkles
            size={15}
            className="mt-px shrink-0 text-ink-subtle transition group-hover:text-brand"
          />
          {suggestion}
        </button>
      ))}
    </div>
  </div>
)

/* -------------------------------------------------------------------------- */

export const ChatComponent = ({ messages = [], isThinking = false, hasDocs = false, onSend }) => {
  const [draft, setDraft] = useState('')
  const textareaRef = useRef(null)
  const scrollRef = useRef(null)

  const canSend = draft.trim().length > 0 && !isThinking

  useLayoutEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`
  }, [draft])

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    })
  }, [messages, isThinking])

  const submit = () => {
    if (!canSend) return
    onSend?.(draft)
    setDraft('')
  }

  const handleSuggestion = (suggestion) => {
    setDraft(suggestion)
    textareaRef.current?.focus()
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={scrollRef} className="scroll-slim min-h-0 flex-1 overflow-y-auto">
        {messages.length === 0 && !isThinking ? (
          <EmptyState hasDocs={hasDocs} onPick={handleSuggestion} />
        ) : (
          <div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 sm:px-6">
            {messages.map((message) => (
              <Message key={message.id} message={message} />
            ))}
            {isThinking && <TypingIndicator />}
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-line bg-surface/80 px-4 py-4 backdrop-blur-xl sm:px-6">
        <div className="mx-auto w-full max-w-3xl">
          <div className="flex items-end gap-2 rounded-2xl border border-line bg-surface p-2 shadow-lift transition focus-within:border-brand/50 focus-within:ring-4 focus-within:ring-brand/10">
            <textarea
              ref={textareaRef}
              rows={1}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  submit()
                }
              }}
              placeholder="Ask a question about your documents…"
              aria-label="Message"
              className="scroll-slim max-h-[200px] min-h-[40px] flex-1 resize-none bg-transparent px-2.5 py-2.5 text-[14px] leading-relaxed text-ink outline-none placeholder:text-ink-subtle"
            />

            <button
              type="button"
              onClick={submit}
              disabled={!canSend}
              aria-label="Send message"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand text-brand-ink transition enabled:hover:bg-brand-hover enabled:active:scale-95 disabled:cursor-not-allowed disabled:bg-sunken disabled:text-ink-subtle"
            >
              <ArrowUp size={18} strokeWidth={2.4} />
            </button>
          </div>

          <p className="mt-2 px-1 text-center text-[11px] text-ink-subtle">
            <kbd className="rounded border border-line bg-sunken px-1 py-px font-sans text-[10px]">
              Enter
            </kbd>{' '}
            to send ·{' '}
            <kbd className="rounded border border-line bg-sunken px-1 py-px font-sans text-[10px]">
              Shift + Enter
            </kbd>{' '}
            for a new line
          </p>
        </div>
      </div>
    </div>
  )
}
