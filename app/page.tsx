'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { FiCpu, FiGitMerge } from 'react-icons/fi'
import { Switch } from '@/components/ui/switch'
import ChatSidebar from './sections/ChatSidebar'
import ChatArea from './sections/ChatArea'

// ---- Constants ----
const AGENT_ID = '69a177acc9b0fb4e32c2e665'

// Sub-agent info for status display
const SUB_AGENTS = [
  { id: '69a1773c3089928782cb8c7c', name: 'Model Selection', short: 'Models' },
  { id: '69a17753c630aea0386cccff', name: 'Agent Creation', short: 'Agents' },
  { id: '69a17771095ad0316e3ee76b', name: 'Knowledge Base', short: 'KB' },
  { id: '69a17790095ad0316e3ee76f', name: 'Orchestration', short: 'Orchestration' },
]
const STORAGE_KEY = 'arch-advisor-consultations'

// ---- Types ----
interface ParsedResponse {
  recommendation: string
  architecture_pattern: string
  summary: string
}

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  parsed?: ParsedResponse
  error?: boolean
}

interface Consultation {
  id: string
  title: string
  messages: Message[]
  createdAt: string
  sessionId: string
}

// ---- Sample Data ----
const SAMPLE_MESSAGES: Message[] = [
  {
    id: 'sample-1',
    role: 'user',
    content: 'I need a customer support chatbot that can answer questions from our product docs, check order status in our database, and create support tickets in Zendesk when it cannot resolve an issue.',
    timestamp: new Date(Date.now() - 120000).toISOString(),
  },
  {
    id: 'sample-2',
    role: 'assistant',
    content: '',
    timestamp: new Date(Date.now() - 60000).toISOString(),
    parsed: {
      architecture_pattern: 'Manager-Subagent',
      summary: 'A Manager-Subagent pattern with a Customer Support Manager coordinating three specialized sub-agents for knowledge retrieval, order lookup, and ticket creation.',
      recommendation: `## Architecture Pattern\n\n**Manager-Subagent** - A manager agent orchestrates three specialized sub-agents, each handling a distinct capability.\n\n## Agents Table\n\n| Agent Name | Role | Model | Description |\n|---|---|---|---|\n| Support Manager | Manager | GPT-4o | Routes user queries to the appropriate sub-agent based on intent classification |\n| Knowledge Agent | Sub-agent | GPT-4o-mini | Retrieves answers from product documentation using RAG |\n| Order Lookup Agent | Sub-agent | GPT-4o-mini | Queries the order database to check status and return details |\n| Ticket Agent | Sub-agent | GPT-4o-mini | Creates and updates Zendesk support tickets when issues cannot be resolved |\n\n## Knowledge Base Advice\n\n- **Knowledge Agent** should have a dedicated RAG knowledge base with product documentation, FAQs, and troubleshooting guides\n- Upload PDF/DOCX files of product manuals and support articles\n- Use chunking strategy optimized for Q&A retrieval (512 tokens with 50-token overlap)\n- Re-index weekly to keep content fresh\n\n## Tool Connectors\n\n- **Order Lookup Agent**: Connect to your database API or use a custom tool connector for SQL queries\n- **Ticket Agent**: Use the Zendesk tool connector to create, update, and close tickets\n- **Support Manager**: No direct tools needed; it delegates to sub-agents\n\n## Reasoning\n\nThe Manager-Subagent pattern is recommended because:\n\n1. **Separation of concerns** - Each sub-agent is specialized and independently testable\n2. **Scalability** - New capabilities can be added as new sub-agents without affecting existing ones\n3. **Cost optimization** - Sub-agents use GPT-4o-mini for lower cost, while the manager uses GPT-4o for accurate routing\n4. **Error isolation** - If the ticket creation fails, the knowledge retrieval still works independently`,
    },
  },
]

const SAMPLE_CONSULTATIONS: Consultation[] = [
  {
    id: 'sample-consultation-1',
    title: 'Customer support chatbot with multi-DB...',
    messages: SAMPLE_MESSAGES,
    createdAt: new Date(Date.now() - 120000).toISOString(),
    sessionId: 'sample-session-1',
  },
  {
    id: 'sample-consultation-2',
    title: 'Blog writer with automated research...',
    messages: [],
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    sessionId: 'sample-session-2',
  },
]

// ---- ErrorBoundary ----
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---- Helpers ----
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9)
}

function loadConsultations(): Consultation[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveConsultations(c: Consultation[]) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(c))
  } catch {
    // localStorage may be full
  }
}

function parseAgentResponse(result: any): ParsedResponse {
  const agentResult = result?.response?.result

  if (typeof agentResult === 'string') {
    try {
      const parsed = JSON.parse(agentResult)
      return {
        recommendation: parsed?.recommendation ?? agentResult,
        architecture_pattern: parsed?.architecture_pattern ?? 'Unknown',
        summary: parsed?.summary ?? (typeof agentResult === 'string' ? agentResult.substring(0, 200) : ''),
      }
    } catch {
      return {
        recommendation: agentResult,
        architecture_pattern: 'Unknown',
        summary: agentResult.substring(0, 200),
      }
    }
  }

  if (agentResult && typeof agentResult === 'object') {
    return {
      recommendation: agentResult?.recommendation ?? '',
      architecture_pattern: agentResult?.architecture_pattern ?? '',
      summary: agentResult?.summary ?? '',
    }
  }

  const fallbackText = result?.response?.message ?? 'No response received'
  return {
    recommendation: fallbackText,
    architecture_pattern: 'Unknown',
    summary: typeof fallbackText === 'string' ? fallbackText.substring(0, 200) : '',
  }
}

// ---- Main Page ----
export default function Page() {
  const [consultations, setConsultations] = useState<Consultation[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [showSample, setShowSample] = useState(false)
  const [mounted, setMounted] = useState(false)

  // Load from localStorage on mount
  useEffect(() => {
    setMounted(true)
    const stored = loadConsultations()
    setConsultations(stored)
    if (stored.length > 0) {
      setActiveId(stored[0].id)
    }
  }, [])

  // Save to localStorage when consultations change
  useEffect(() => {
    if (mounted && !showSample) {
      saveConsultations(consultations)
    }
  }, [consultations, mounted, showSample])

  const activeConsultation = showSample
    ? SAMPLE_CONSULTATIONS[0]
    : Array.isArray(consultations)
    ? consultations.find((c) => c.id === activeId) ?? null
    : null

  const displayConsultations = showSample ? SAMPLE_CONSULTATIONS : consultations
  const displayMessages: Message[] = activeConsultation?.messages ?? []

  const createNewConsultation = useCallback(() => {
    if (showSample) {
      setShowSample(false)
    }
    const newC: Consultation = {
      id: generateId(),
      title: 'New Consultation',
      messages: [],
      createdAt: new Date().toISOString(),
      sessionId: generateId(),
    }
    setConsultations((prev) => [newC, ...prev])
    setActiveId(newC.id)
    setError(null)
  }, [showSample])

  const deleteConsultation = useCallback(
    (id: string) => {
      setConsultations((prev) => {
        const filtered = prev.filter((c) => c.id !== id)
        if (activeId === id) {
          setActiveId(filtered.length > 0 ? filtered[0].id : null)
        }
        return filtered
      })
    },
    [activeId]
  )

  const selectConsultation = useCallback((id: string) => {
    if (showSample) return
    setActiveId(id)
    setError(null)
  }, [showSample])

  const lastUserMessage = React.useRef<string>('')

  const sendMessage = useCallback(
    async (content: string) => {
      if (showSample) {
        setShowSample(false)
      }

      let currentId = activeId
      let currentSessionId = ''

      // If no active consultation, create one
      if (!currentId || !consultations.find((c) => c.id === currentId)) {
        const newC: Consultation = {
          id: generateId(),
          title: content.length > 50 ? content.substring(0, 50) + '...' : content,
          messages: [],
          createdAt: new Date().toISOString(),
          sessionId: generateId(),
        }
        currentId = newC.id
        currentSessionId = newC.sessionId
        setConsultations((prev) => [newC, ...prev])
        setActiveId(currentId)
      } else {
        const found = consultations.find((c) => c.id === currentId)
        currentSessionId = found?.sessionId ?? generateId()
      }

      const userMsg: Message = {
        id: generateId(),
        role: 'user',
        content,
        timestamp: new Date().toISOString(),
      }

      lastUserMessage.current = content

      // Update consultation with user message and title
      setConsultations((prev) =>
        prev.map((c) => {
          if (c.id === currentId) {
            const isFirstMsg = c.messages.length === 0
            return {
              ...c,
              messages: [...c.messages, userMsg],
              title: isFirstMsg ? (content.length > 50 ? content.substring(0, 50) + '...' : content) : c.title,
            }
          }
          return c
        })
      )

      setIsLoading(true)
      setError(null)
      setActiveAgentId(AGENT_ID)

      try {
        const result = await callAIAgent(content, AGENT_ID, {
          session_id: currentSessionId,
        })

        setActiveAgentId(null)

        if (result?.success) {
          const parsed = parseAgentResponse(result)
          const assistantMsg: Message = {
            id: generateId(),
            role: 'assistant',
            content: parsed.recommendation || parsed.summary || 'Recommendation generated.',
            timestamp: new Date().toISOString(),
            parsed,
          }
          setConsultations((prev) =>
            prev.map((c) => {
              if (c.id === currentId) {
                return { ...c, messages: [...c.messages, assistantMsg] }
              }
              return c
            })
          )
        } else {
          const errText = result?.error ?? result?.response?.message ?? 'Failed to get recommendation. Please try again.'
          setError(errText)
          const errorMsg: Message = {
            id: generateId(),
            role: 'assistant',
            content: errText,
            timestamp: new Date().toISOString(),
            error: true,
          }
          setConsultations((prev) =>
            prev.map((c) => {
              if (c.id === currentId) {
                return { ...c, messages: [...c.messages, errorMsg] }
              }
              return c
            })
          )
        }
      } catch (err) {
        setActiveAgentId(null)
        const errText = err instanceof Error ? err.message : 'Network error. Please try again.'
        setError(errText)
        const errorMsg: Message = {
          id: generateId(),
          role: 'assistant',
          content: errText,
          timestamp: new Date().toISOString(),
          error: true,
        }
        setConsultations((prev) =>
          prev.map((c) => {
            if (c.id === currentId) {
              return { ...c, messages: [...c.messages, errorMsg] }
            }
            return c
          })
        )
      } finally {
        setIsLoading(false)
      }
    },
    [activeId, consultations, showSample]
  )

  const handleRetry = useCallback(() => {
    if (lastUserMessage.current) {
      // Remove last error message
      setConsultations((prev) =>
        prev.map((c) => {
          if (c.id === activeId) {
            const msgs = [...c.messages]
            if (msgs.length > 0 && msgs[msgs.length - 1].error) {
              msgs.pop()
            }
            // Also remove the last user message since sendMessage will re-add it
            if (msgs.length > 0 && msgs[msgs.length - 1].role === 'user') {
              msgs.pop()
            }
            return { ...c, messages: msgs }
          }
          return c
        })
      )
      sendMessage(lastUserMessage.current)
    }
  }, [activeId, sendMessage])

  return (
    <ErrorBoundary>
      <div className="h-screen flex flex-col bg-gradient-to-br from-[hsl(210,20%,97%)] via-[hsl(220,25%,95%)] to-[hsl(230,15%,97%)] text-foreground">
        {/* Main Layout */}
        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <ChatSidebar
            consultations={displayConsultations}
            activeConsultationId={showSample ? SAMPLE_CONSULTATIONS[0].id : activeId}
            onSelectConsultation={selectConsultation}
            onNewConsultation={createNewConsultation}
            onDeleteConsultation={deleteConsultation}
            isMobileOpen={sidebarOpen}
            onCloseMobile={() => setSidebarOpen(false)}
          />

          {/* Chat Area */}
          <ChatArea
            messages={displayMessages}
            isLoading={isLoading}
            error={error}
            onSendMessage={sendMessage}
            onRetry={handleRetry}
            onToggleSidebar={() => setSidebarOpen(true)}
          />
        </div>

        {/* Bottom Status Bar */}
        <div className="border-t border-border/40 bg-white/50 backdrop-blur-[16px] px-4 py-2 flex items-center justify-between text-xs shrink-0">
          <div className="flex items-center gap-4">
            {/* Agent Status */}
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${activeAgentId ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30'}`} />
              <span className="text-muted-foreground">
                {activeAgentId ? 'Manager orchestrating 4 advisors...' : 'Architecture Manager ready'}
              </span>
            </div>
            <div className="hidden sm:flex items-center gap-1.5 text-muted-foreground/60">
              <FiGitMerge className="w-3 h-3" />
              <span>Manager + {SUB_AGENTS.length} sub-agents</span>
            </div>
            {/* Sub-agent indicators */}
            <div className="hidden md:flex items-center gap-2">
              {SUB_AGENTS.map((sa) => (
                <div key={sa.id} className="flex items-center gap-1">
                  <div className={`w-1.5 h-1.5 rounded-full ${activeAgentId ? 'bg-blue-400 animate-pulse' : 'bg-muted-foreground/20'}`} />
                  <span className="text-muted-foreground/50">{sa.short}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Sample Data Toggle */}
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Sample Data</span>
            <Switch
              checked={showSample}
              onCheckedChange={(checked) => {
                setShowSample(checked)
                if (!checked) {
                  // Restore real state
                  const stored = loadConsultations()
                  setConsultations(stored)
                  setActiveId(stored.length > 0 ? stored[0].id : null)
                }
              }}
            />
          </div>
        </div>
      </div>
    </ErrorBoundary>
  )
}
