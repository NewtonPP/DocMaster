import React, { useCallback, useState } from 'react'
import { Menu, Moon, PanelLeftClose, ShieldCheck, Sun, Trash2 } from 'lucide-react'

import { BrandMark } from '../components/BrandMark'
import { ChatComponent } from '../components/ChatComponent'
import { FileUploadComponent } from '../components/FileUploadComponent'
import { useTheme } from '../hooks/useTheme'

const CHAT_URL = import.meta.env.VITE_GET_CHAT_URL
const UPLOAD_URL = import.meta.env.VITE_POST_FILE_UPLOAD_URL

const newId = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`

export const ChatPage = () => {
  const { theme, toggleTheme } = useTheme()

  const [docs, setDocs] = useState([])
  const [messages, setMessages] = useState([])
  const [isThinking, setIsThinking] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const readyDocs = docs.filter((doc) => doc.status === 'ready').length

  /* ----------------------------------------------------------------- upload */
  const uploadFile = useCallback(async (file) => {
    const id = newId()

    setDocs((prev) => [
      ...prev,
      { id, name: file.name, size: file.size, status: 'uploading' },
    ])

    const patch = (changes) =>
      setDocs((prev) => prev.map((doc) => (doc.id === id ? { ...doc, ...changes } : doc)))

    if (!UPLOAD_URL) {
      patch({ status: 'error', error: 'VITE_POST_FILE_UPLOAD_URL is not configured.' })
      return
    }

    try {
      const body = new FormData()
      body.append('pdf', file)

      const res = await fetch(UPLOAD_URL, { method: 'POST', body })
      if (!res.ok) throw new Error(`Upload failed (${res.status})`)

      patch({ status: 'ready' })
    } catch (error) {
      patch({ status: 'error', error: error.message || 'Upload failed.' })
    }
  }, [])

  const handleUpload = useCallback(
    (fileList) => {
      Array.from(fileList)
        .filter((file) => file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf'))
        .forEach(uploadFile)
    },
    [uploadFile],
  )

  const handleRemoveDoc = useCallback(
    (id) => setDocs((prev) => prev.filter((doc) => doc.id !== id)),
    [],
  )

  /* ------------------------------------------------------------------- chat */
  const handleSend = useCallback(
    async (text) => {
      const question = text.trim()
      if (!question || isThinking) return

      setMessages((prev) => [
        ...prev,
        { id: newId(), role: 'user', content: question, at: Date.now() },
      ])
      setIsThinking(true)

      const reply = (content, isError = false) =>
        setMessages((prev) => [
          ...prev,
          { id: newId(), role: 'assistant', content, at: Date.now(), isError },
        ])

      if (!CHAT_URL) {
        setIsThinking(false)
        reply('VITE_GET_CHAT_URL is not configured. Add it to your client .env file.', true)
        return
      }

      try {
        const res = await fetch(`${CHAT_URL}?message=${encodeURIComponent(question)}`)
        if (!res.ok) throw new Error(`The server responded with ${res.status}.`)

        const data = await res.json()
        reply(data.message ?? 'No answer came back from the server.')
      } catch (error) {
        reply(
          `Something went wrong reaching the server. ${error.message || ''}`.trim(),
          true,
        )
      } finally {
        setIsThinking(false)
      }
    },
    [isThinking],
  )

  const handleClearChat = useCallback(() => setMessages([]), [])

  /* ----------------------------------------------------------------- render */
  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-canvas text-ink">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="animate-fade fixed inset-0 z-30 bg-black/45 backdrop-blur-[2px] lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[86%] max-w-[340px] flex-col border-r border-line bg-surface lg:static lg:z-auto lg:flex lg:w-[340px] lg:max-w-none ${
          sidebarOpen ? 'animate-slide-in flex' : 'hidden'
        }`}
      >
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <BrandMark />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[15px] font-semibold tracking-tight">DocMaster</h1>
            <p className="truncate text-xs text-ink-subtle">Chat with your documents</p>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="grid h-8 w-8 place-items-center rounded-lg text-ink-muted transition hover:bg-sunken hover:text-ink lg:hidden"
          >
            <PanelLeftClose size={17} />
          </button>
        </div>

        <FileUploadComponent docs={docs} onUpload={handleUpload} onRemove={handleRemoveDoc} />

        <div className="border-t border-line px-5 py-3.5">
          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-ink-subtle">
            <ShieldCheck size={14} className="mt-px shrink-0" />
            <span>Answers are generated only from the documents you upload.</span>
          </p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-line bg-surface/80 px-4 backdrop-blur-xl sm:px-6">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
            className="grid h-9 w-9 place-items-center rounded-lg text-ink-muted transition hover:bg-sunken hover:text-ink lg:hidden"
          >
            <Menu size={18} />
          </button>

          <div className="flex min-w-0 flex-1 items-center gap-3">
            <BrandMark size="sm" className="lg:hidden" />
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold tracking-tight">Conversation</h2>
              <p className="truncate text-xs text-ink-subtle">
                {readyDocs > 0
                  ? `${readyDocs} document${readyDocs > 1 ? 's' : ''} indexed`
                  : 'No documents indexed yet'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClearChat}
                className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-ink-muted transition hover:bg-sunken hover:text-ink"
              >
                <Trash2 size={15} />
                <span className="hidden sm:inline">Clear</span>
              </button>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="grid h-9 w-9 place-items-center rounded-lg text-ink-muted transition hover:bg-sunken hover:text-ink"
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </header>

        <ChatComponent
          messages={messages}
          isThinking={isThinking}
          hasDocs={readyDocs > 0}
          onSend={handleSend}
        />
      </div>
    </div>
  )
}
