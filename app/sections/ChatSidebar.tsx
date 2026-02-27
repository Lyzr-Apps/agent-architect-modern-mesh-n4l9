'use client'

import React, { useState } from 'react'
import { FiPlus, FiMessageSquare, FiClock, FiTrash2, FiX, FiChevronDown, FiChevronRight, FiGitMerge, FiCpu, FiDatabase, FiLayers, FiTool } from 'react-icons/fi'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'

const SUB_AGENTS = [
  { name: 'Model Selection Advisor', icon: FiCpu, description: 'LLM provider, model, temperature', color: 'text-blue-600 bg-blue-50 border-blue-200' },
  { name: 'Agent Creation Advisor', icon: FiTool, description: 'Agent types, tools, configurations', color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
  { name: 'Knowledge Base Advisor', icon: FiDatabase, description: 'RAG setup, document ingestion', color: 'text-purple-600 bg-purple-50 border-purple-200' },
  { name: 'Orchestration Advisor', icon: FiLayers, description: 'Architecture pattern, workflow', color: 'text-orange-600 bg-orange-50 border-orange-200' },
]

interface Consultation {
  id: string
  title: string
  messages: Array<{
    id: string
    role: 'user' | 'assistant'
    content: string
    timestamp: string
    parsed?: {
      recommendation: string
      architecture_pattern: string
      summary: string
    }
  }>
  createdAt: string
  sessionId: string
}

interface ChatSidebarProps {
  consultations: Consultation[]
  activeConsultationId: string | null
  onSelectConsultation: (id: string) => void
  onNewConsultation: () => void
  onDeleteConsultation: (id: string) => void
  isMobileOpen: boolean
  onCloseMobile: () => void
}

export default function ChatSidebar({
  consultations,
  activeConsultationId,
  onSelectConsultation,
  onNewConsultation,
  onDeleteConsultation,
  isMobileOpen,
  onCloseMobile,
}: ChatSidebarProps) {
  const [archExpanded, setArchExpanded] = useState(false)

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr)
      const now = new Date()
      const diffMs = now.getTime() - d.getTime()
      const diffMins = Math.floor(diffMs / 60000)
      if (diffMins < 1) return 'Just now'
      if (diffMins < 60) return `${diffMins}m ago`
      const diffHrs = Math.floor(diffMins / 60)
      if (diffHrs < 24) return `${diffHrs}h ago`
      const diffDays = Math.floor(diffHrs / 24)
      if (diffDays < 7) return `${diffDays}d ago`
      return d.toLocaleDateString()
    } catch {
      return ''
    }
  }

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-border/50">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <FiGitMerge className="w-5 h-5 text-primary" />
            <span className="font-semibold text-sm text-foreground">Consultations</span>
          </div>
          <button
            className="md:hidden p-1 rounded hover:bg-muted"
            onClick={onCloseMobile}
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>
        <Button
          onClick={() => { onNewConsultation(); onCloseMobile(); }}
          className="w-full gap-2 bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl text-sm"
          size="sm"
        >
          <FiPlus className="w-4 h-4" />
          New Consultation
        </Button>
      </div>

      {/* Consultation List */}
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {Array.isArray(consultations) && consultations.length > 0 ? (
            consultations.map((c) => (
              <button
                key={c.id}
                onClick={() => { onSelectConsultation(c.id); onCloseMobile(); }}
                className={`w-full text-left p-3 rounded-xl transition-all duration-200 group relative ${activeConsultationId === c.id ? 'bg-accent text-accent-foreground shadow-sm' : 'hover:bg-muted/60 text-foreground/80'}`}
              >
                <div className="flex items-start gap-2">
                  <FiMessageSquare className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{c.title || 'New Consultation'}</p>
                    <div className="flex items-center gap-1 mt-1">
                      <FiClock className="w-3 h-3 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">{formatDate(c.createdAt)}</span>
                    </div>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); onDeleteConsultation(c.id); }}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-destructive/10 hover:text-destructive transition-opacity"
                  >
                    <FiTrash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </button>
            ))
          ) : (
            <div className="p-4 text-center">
              <FiMessageSquare className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
              <p className="text-xs text-muted-foreground">No consultations yet</p>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Agent Architecture Panel */}
      <div className="border-t border-border/50">
        <button
          onClick={() => setArchExpanded(!archExpanded)}
          className="w-full flex items-center justify-between p-3 hover:bg-muted/40 transition-colors text-sm"
        >
          <div className="flex items-center gap-2">
            <FiGitMerge className="w-4 h-4 text-muted-foreground" />
            <span className="font-medium text-foreground/80">Agent Architecture</span>
          </div>
          {archExpanded ? <FiChevronDown className="w-4 h-4 text-muted-foreground" /> : <FiChevronRight className="w-4 h-4 text-muted-foreground" />}
        </button>
        {archExpanded && (
          <div className="px-3 pb-3 space-y-2">
            {/* Manager */}
            <div className="p-2.5 rounded-xl bg-primary/5 border border-primary/20">
              <div className="flex items-center gap-2 mb-1">
                <FiGitMerge className="w-3.5 h-3.5 text-primary" />
                <span className="text-xs font-semibold text-primary">Architecture Manager</span>
              </div>
              <p className="text-[10px] text-muted-foreground leading-relaxed">GPT-4.1 -- Orchestrates all 4 advisors and synthesizes recommendations</p>
            </div>

            {/* Connector line */}
            <div className="flex justify-center">
              <div className="w-px h-3 bg-border" />
            </div>

            {/* Sub-agents */}
            <div className="space-y-1.5">
              {SUB_AGENTS.map((agent) => {
                const Icon = agent.icon
                return (
                  <div key={agent.name} className={`p-2 rounded-lg border ${agent.color}`}>
                    <div className="flex items-center gap-2">
                      <Icon className="w-3 h-3 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium truncate">{agent.name}</p>
                        <p className="text-[10px] opacity-70">{agent.description}</p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            <p className="text-[10px] text-muted-foreground/60 text-center mt-2">
              Each advisor has its own dedicated Knowledge Base
            </p>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-72 border-r border-border/50 bg-white/60 backdrop-blur-[16px] flex-col h-full">
        {sidebarContent}
      </aside>

      {/* Mobile overlay sidebar */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onCloseMobile} />
          <aside className="absolute left-0 top-0 bottom-0 w-72 bg-background border-r border-border shadow-xl flex flex-col">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  )
}
