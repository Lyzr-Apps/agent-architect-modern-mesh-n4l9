'use client'

import React, { useState, useRef, useEffect } from 'react'
import { FiSend, FiUser, FiCpu, FiAlertCircle, FiRefreshCw, FiLayers, FiDatabase, FiTool, FiMenu, FiGitMerge } from 'react-icons/fi'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import RecommendationCard from './RecommendationCard'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  parsed?: {
    recommendation: string
    architecture_pattern: string
    summary: string
  }
  error?: boolean
}

interface ChatAreaProps {
  messages: Message[]
  isLoading: boolean
  error: string | null
  onSendMessage: (message: string) => void
  onRetry: () => void
  onToggleSidebar: () => void
}

const EXAMPLE_CHIPS = [
  {
    label: 'Blog writer with research',
    prompt: 'I need an AI agent that researches topics on the web, finds relevant sources, then writes a well-structured blog post with citations. It should also optimize for SEO.',
  },
  {
    label: 'Multi-DB support chatbot',
    prompt: 'Build a customer support chatbot that can query multiple databases (PostgreSQL for orders, MongoDB for products, Elasticsearch for FAQs) and provide unified answers. It needs to handle ticket creation in Zendesk when it cannot resolve.',
  },
  {
    label: 'SDR email outreach',
    prompt: 'I want an SDR agent that takes a list of leads, researches each company, personalizes email outreach, sends via Gmail, and tracks responses. Should also update CRM with engagement data.',
  },
]

function SkeletonLoader() {
  const advisors = [
    { name: 'Model Selection Advisor', color: 'bg-blue-100' },
    { name: 'Agent Creation Advisor', color: 'bg-emerald-100' },
    { name: 'Knowledge Base Advisor', color: 'bg-purple-100' },
    { name: 'Orchestration Advisor', color: 'bg-orange-100' },
  ]
  return (
    <div className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18] shadow-md rounded-[0.875rem] p-5 space-y-4">
      {/* Orchestration status */}
      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
        <div className="w-4 h-4 border-2 border-primary/40 border-t-primary rounded-full animate-spin" />
        <span>Manager coordinating 4 advisors...</span>
      </div>
      {/* Advisor progress indicators */}
      <div className="grid grid-cols-2 gap-2 mb-3">
        {advisors.map((a) => (
          <div key={a.name} className={`flex items-center gap-2 px-3 py-2 rounded-lg ${a.color} animate-pulse`}>
            <div className="w-2 h-2 rounded-full bg-current opacity-40" />
            <span className="text-[11px] font-medium opacity-60">{a.name}</span>
          </div>
        ))}
      </div>
      <div className="h-7 w-36 bg-muted rounded-full animate-pulse" />
      <div className="h-4 w-3/4 bg-muted rounded animate-pulse" />
      <div className="space-y-3 mt-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="border border-border/30 rounded-xl p-4 space-y-2">
            <div className="flex items-center gap-2">
              <div className="h-4 w-4 bg-muted rounded animate-pulse" />
              <div className="h-4 w-40 bg-muted rounded animate-pulse" />
            </div>
            <div className="space-y-1.5 pl-6">
              <div className="h-3 w-full bg-muted/60 rounded animate-pulse" />
              <div className="h-3 w-5/6 bg-muted/60 rounded animate-pulse" />
              <div className="h-3 w-4/6 bg-muted/60 rounded animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function WelcomeState({ onChipClick }: { onChipClick: (prompt: string) => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-full px-6 py-16 text-center">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center mb-6 shadow-lg shadow-blue-500/20">
        <FiGitMerge className="w-8 h-8 text-white" />
      </div>
      <h2 className="text-2xl font-bold text-foreground mb-2">Agent Architecture Advisor</h2>
      <p className="text-muted-foreground max-w-md mb-2 text-sm leading-relaxed">
        Describe your use case and get a comprehensive architecture recommendation. A manager agent orchestrates 4 specialized advisors -- each analyzing your use case through a different lens.
      </p>

      {/* Orchestration visual */}
      <div className="flex items-center gap-3 mb-6">
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-700">
          <FiCpu className="w-3 h-3" />
          <span className="text-[11px] font-medium">Models</span>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700">
          <FiTool className="w-3 h-3" />
          <span className="text-[11px] font-medium">Agents</span>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-purple-50 border border-purple-200 text-purple-700">
          <FiDatabase className="w-3 h-3" />
          <span className="text-[11px] font-medium">KB</span>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-orange-50 border border-orange-200 text-orange-700">
          <FiLayers className="w-3 h-3" />
          <span className="text-[11px] font-medium">Orchestration</span>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-muted-foreground/60 mb-8">
        <FiGitMerge className="w-3.5 h-3.5" />
        <span>Manager-Subagent orchestration</span>
        <span className="mx-1">|</span>
        <FiDatabase className="w-3.5 h-3.5" />
        <span>4 dedicated Knowledge Bases</span>
      </div>
      <div className="space-y-2 w-full max-w-lg">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Try an example</p>
        {EXAMPLE_CHIPS.map((chip) => (
          <button
            key={chip.label}
            onClick={() => onChipClick(chip.prompt)}
            className="w-full text-left px-4 py-3 rounded-xl bg-white/60 backdrop-blur-sm border border-border/40 hover:border-primary/30 hover:bg-white/80 hover:shadow-sm transition-all duration-200 text-sm text-foreground/70 hover:text-foreground"
          >
            <span className="font-medium">{chip.label}</span>
            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{chip.prompt}</p>
          </button>
        ))}
      </div>
    </div>
  )
}

function MessageBubble({ message, isLoading, error, onRetry }: { message: Message; isLoading?: boolean; error?: string | null; onRetry?: () => void }) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end mb-4">
        <div className="flex items-start gap-2 max-w-[85%]">
          <div className="bg-primary text-primary-foreground px-4 py-3 rounded-2xl rounded-tr-md shadow-sm">
            <p className="text-sm leading-relaxed">{message.content}</p>
          </div>
          <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
            <FiUser className="w-3.5 h-3.5 text-primary" />
          </div>
        </div>
      </div>
    )
  }

  // Assistant message
  return (
    <div className="flex justify-start mb-6">
      <div className="flex items-start gap-3 max-w-[92%] w-full">
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
          <FiCpu className="w-3.5 h-3.5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          {message.error ? (
            <div className="bg-destructive/5 border border-destructive/20 rounded-xl p-4">
              <div className="flex items-center gap-2 text-destructive mb-2">
                <FiAlertCircle className="w-4 h-4" />
                <span className="font-medium text-sm">Something went wrong</span>
              </div>
              <p className="text-sm text-destructive/70 mb-3">{message.content}</p>
              {onRetry && (
                <Button variant="outline" size="sm" onClick={onRetry} className="gap-2 text-xs rounded-xl">
                  <FiRefreshCw className="w-3.5 h-3.5" />
                  Try again
                </Button>
              )}
            </div>
          ) : message.parsed ? (
            <RecommendationCard data={message.parsed} />
          ) : (
            <div className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18] shadow-md rounded-[0.875rem] px-5 py-4">
              <p className="text-sm text-foreground/70 leading-relaxed whitespace-pre-wrap">{message.content}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function ChatArea({ messages, isLoading, error, onSendMessage, onRetry, onToggleSidebar }: ChatAreaProps) {
  const [inputValue, setInputValue] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, isLoading])

  const handleSubmit = () => {
    const trimmed = inputValue.trim()
    if (!trimmed || isLoading) return
    onSendMessage(trimmed)
    setInputValue('')
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputValue(e.target.value)
    const el = e.target
    el.style.height = 'auto'
    const maxH = 240 // ~10 rows
    el.style.height = Math.min(el.scrollHeight, maxH) + 'px'
  }

  const handleChipClick = (prompt: string) => {
    setInputValue(prompt)
    if (textareaRef.current) {
      textareaRef.current.focus()
      textareaRef.current.style.height = 'auto'
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 240) + 'px'
        }
      }, 0)
    }
  }

  const hasMessages = Array.isArray(messages) && messages.length > 0

  return (
    <div className="flex flex-col h-full flex-1 min-w-0">
      {/* Chat Header */}
      <div className="border-b border-border/50 bg-white/60 backdrop-blur-[16px] px-4 md:px-6 py-3 flex items-center gap-3 shrink-0">
        <button
          onClick={onToggleSidebar}
          className="md:hidden p-1.5 rounded-lg hover:bg-muted transition-colors"
        >
          <FiMenu className="w-5 h-5 text-foreground/70" />
        </button>
        <div className="flex items-center gap-3 flex-1">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-sm">
            <FiGitMerge className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-foreground text-base leading-tight">Agent Architecture Advisor</h1>
            <p className="text-xs text-muted-foreground">Manager + 4 Specialized Advisors</p>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        {!hasMessages && !isLoading ? (
          <WelcomeState onChipClick={handleChipClick} />
        ) : (
          <div className="max-w-3xl mx-auto px-4 md:px-6 py-6">
            {Array.isArray(messages) && messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                isLoading={isLoading}
                error={error}
                onRetry={msg.error ? onRetry : undefined}
              />
            ))}
            {isLoading && (
              <div className="flex justify-start mb-6">
                <div className="flex items-start gap-3 max-w-[92%] w-full">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                    <FiCpu className="w-3.5 h-3.5 text-white" />
                  </div>
                  <div className="flex-1">
                    <SkeletonLoader />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="border-t border-border/50 bg-white/60 backdrop-blur-[16px] px-4 md:px-6 py-3 shrink-0">
        <div className="max-w-3xl mx-auto">
          <div className="bg-white/80 border border-border/60 rounded-2xl shadow-sm flex items-end gap-2 p-2 focus-within:border-primary/30 focus-within:shadow-md transition-all">
            <textarea
              ref={textareaRef}
              value={inputValue}
              onChange={handleTextareaChange}
              onKeyDown={handleKeyDown}
              placeholder="Describe your use case -- e.g., 'A support chatbot that answers from company docs and creates Jira tickets when it can't resolve.'"
              rows={3}
              className="flex-1 resize-none bg-transparent border-none outline-none text-sm text-foreground placeholder:text-muted-foreground/50 px-3 py-2 min-h-[72px] max-h-[240px]"
              disabled={isLoading}
            />
            <Button
              onClick={handleSubmit}
              disabled={!inputValue.trim() || isLoading}
              size="sm"
              className="rounded-xl px-4 h-9 gap-2 shrink-0 bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-40"
            >
              {isLoading ? (
                <span className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
              ) : (
                <FiSend className="w-4 h-4" />
              )}
              <span className="hidden sm:inline text-xs font-medium">{isLoading ? 'Analyzing...' : 'Get Recommendation'}</span>
            </Button>
          </div>
          <p className="text-[10px] text-muted-foreground/50 mt-1.5 text-center">Press Enter to send, Shift+Enter for new line</p>
        </div>
      </div>
    </div>
  )
}
