'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Send, Menu, X, Upload, Link as LinkIcon, Trash2, FileText, Globe, Loader } from 'lucide-react'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources?: string[]
  timestamp: Date
}

interface KnowledgeSource {
  id: string
  name: string
  type: 'file' | 'url'
  uploadedAt: Date
}

export default function HomePage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sources, setSources] = useState<KnowledgeSource[]>([])
  const [loading, setLoading] = useState(false)
  const [urlInput, setUrlInput] = useState('')
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const AGENT_ID = '6931c76d8691a38cc48bc037'

  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]')
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight
      }
    }
  }, [messages])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputValue.trim()) return

    const userMessage: Message = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: inputValue,
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInputValue('')
    setLoading(true)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: inputValue,
          agent_id: AGENT_ID
        })
      })

      const data = await response.json()

      const assistantContent = data.response?.result
        ?? data.response?.answer
        ?? data.response?.response
        ?? (typeof data.response === 'string' ? data.response : null)
        ?? data.raw_response
        ?? 'Unable to generate response'

      const extractedSources = data.response?.sources
        ?? data.response?.documents
        ?? []

      const assistantMessage: Message = {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        content: assistantContent,
        sources: Array.isArray(extractedSources) ? extractedSources : [],
        timestamp: new Date()
      }

      setMessages(prev => [...prev, assistantMessage])
    } catch (error) {
      console.error('Error:', error)
      const errorMessage: Message = {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        content: 'Sorry, there was an error processing your request. Please try again.',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.currentTarget.files
    if (!files) return

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const source: KnowledgeSource = {
        id: `file-${Date.now()}-${i}`,
        name: file.name,
        type: 'file',
        uploadedAt: new Date()
      }
      setSources(prev => [...prev, source])
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleAddUrl = () => {
    if (!urlInput.trim()) return

    const source: KnowledgeSource = {
      id: `url-${Date.now()}`,
      name: urlInput,
      type: 'url',
      uploadedAt: new Date()
    }
    setSources(prev => [...prev, source])
    setUrlInput('')
  }

  const handleRemoveSource = (id: string) => {
    setSources(prev => prev.filter(s => s.id !== id))
  }

  const hasKnowledgeBase = sources.length > 0

  return (
    <div className="h-screen flex bg-white">
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="border-b border-gray-200 bg-white px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Knowledge Base Chatbot</h1>
            <p className="text-sm text-gray-500 mt-1">Ask questions about your documents</p>
          </div>
          <Button
            variant="outline"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="gap-2"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            <span className="hidden sm:inline">
              {sidebarOpen ? 'Close' : 'Manage'} Knowledge Base
            </span>
          </Button>
        </div>

        {/* Chat Area */}
        <ScrollArea className="flex-1 p-6" ref={scrollAreaRef}>
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <div className="mb-6">
                  <FileText size={48} className="mx-auto text-gray-300 mb-4" />
                </div>
                <h2 className="text-xl font-semibold text-gray-900 mb-2">
                  {hasKnowledgeBase ? 'Start Your Conversation' : 'Upload Documents to Get Started'}
                </h2>
                <p className="text-gray-500 mb-6 max-w-sm">
                  {hasKnowledgeBase
                    ? 'Ask questions about your documents and get instant answers powered by AI'
                    : 'Click "Manage Knowledge Base" to upload PDFs, Word documents, text files, or add website URLs'}
                </p>
                {!hasKnowledgeBase && (
                  <Button
                    onClick={() => setSidebarOpen(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    Add Documents or URLs
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4 max-w-4xl mx-auto">
              {messages.map(message => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-2xl px-4 py-3 rounded-lg ${
                      message.role === 'user'
                        ? 'bg-blue-600 text-white rounded-br-none'
                        : 'bg-gray-100 text-gray-900 border border-gray-200 rounded-bl-none'
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    {message.sources && message.sources.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <p className="text-xs font-semibold text-gray-600 mb-2">Sources:</p>
                        <div className="flex flex-wrap gap-2">
                          {message.sources.map((source, idx) => (
                            <Badge
                              key={idx}
                              variant="secondary"
                              className="text-xs cursor-pointer hover:bg-gray-200"
                            >
                              {source}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    <p className="text-xs mt-2 opacity-70">
                      {message.timestamp.toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 text-gray-900 border border-gray-200 rounded-lg rounded-bl-none px-4 py-3 flex items-center gap-2">
                    <Loader size={16} className="animate-spin" />
                    <span className="text-sm text-gray-600">Thinking...</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </ScrollArea>

        {/* Message Input */}
        {hasKnowledgeBase && (
          <div className="border-t border-gray-200 bg-white p-6">
            <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto flex gap-3">
              <Input
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                placeholder="Ask a question about your documents..."
                className="flex-1"
                disabled={loading}
              />
              <Button
                type="submit"
                disabled={loading || !inputValue.trim()}
                className="bg-blue-600 hover:bg-blue-700 text-white gap-2"
              >
                <Send size={18} />
                <span className="hidden sm:inline">Send</span>
              </Button>
            </form>
          </div>
        )}
      </div>

      {/* Knowledge Base Sidebar */}
      {sidebarOpen && (
        <div className="w-96 border-l border-gray-200 bg-white flex flex-col">
          {/* Sidebar Header */}
          <div className="border-b border-gray-200 px-6 py-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Knowledge Base</h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSidebarOpen(false)}
            >
              <X size={20} />
            </Button>
          </div>

          {/* Sidebar Content */}
          <ScrollArea className="flex-1 p-6">
            <div className="space-y-6">
              {/* Upload Section */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-3">Upload Documents</h3>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-gray-300 rounded-lg p-6 cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-colors text-center"
                >
                  <Upload size={24} className="mx-auto text-gray-400 mb-2" />
                  <p className="text-sm font-medium text-gray-700">Drop files here or click</p>
                  <p className="text-xs text-gray-500 mt-1">PDF, DOCX, TXT</p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.docx,.txt"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>

              <Separator />

              {/* URL Section */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-3">Add Website URL</h3>
                <div className="flex gap-2">
                  <Input
                    value={urlInput}
                    onChange={e => setUrlInput(e.target.value)}
                    placeholder="https://example.com"
                    className="flex-1 text-sm"
                    onKeyPress={e => {
                      if (e.key === 'Enter') handleAddUrl()
                    }}
                  />
                  <Button
                    onClick={handleAddUrl}
                    disabled={!urlInput.trim()}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    Add
                  </Button>
                </div>
              </div>

              <Separator />

              {/* Sources List */}
              {sources.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 mb-3">
                    Added Sources ({sources.length})
                  </h3>
                  <div className="space-y-2">
                    {sources.map(source => (
                      <div
                        key={source.id}
                        className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg group hover:bg-gray-100 transition-colors"
                      >
                        {source.type === 'file' ? (
                          <FileText size={16} className="text-gray-500 flex-shrink-0" />
                        ) : (
                          <Globe size={16} className="text-gray-500 flex-shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-900 truncate font-medium">
                            {source.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {source.uploadedAt.toLocaleDateString()}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveSource(source.id)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity text-red-600 hover:bg-red-50"
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {sources.length === 0 && (
                <div className="text-center py-8">
                  <FileText size={32} className="mx-auto text-gray-300 mb-2" />
                  <p className="text-sm text-gray-500">No documents added yet</p>
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
      )}
    </div>
  )
}
