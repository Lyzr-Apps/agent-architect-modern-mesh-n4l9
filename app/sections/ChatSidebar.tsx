'use client'

import React, { useState, useRef } from 'react'
import { FiPlus, FiMessageSquare, FiClock, FiTrash2, FiUpload, FiFile, FiBook, FiX, FiChevronDown, FiChevronRight } from 'react-icons/fi'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { uploadAndTrainDocument, getDocuments } from '@/lib/ragKnowledgeBase'
import type { RAGDocument } from '@/lib/ragKnowledgeBase'

const RAG_ID = '69a16f2200c2d274880f0051'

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
  const [kbExpanded, setKbExpanded] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadMsg, setUploadMsg] = useState('')
  const [documents, setDocuments] = useState<RAGDocument[]>([])
  const [docsLoaded, setDocsLoaded] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const loadDocuments = async () => {
    const result = await getDocuments(RAG_ID)
    if (result.success && Array.isArray(result?.documents)) {
      setDocuments(result.documents)
    }
    setDocsLoaded(true)
  }

  const handleKbToggle = () => {
    const next = !kbExpanded
    setKbExpanded(next)
    if (next && !docsLoaded) {
      loadDocuments()
    }
  }

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setUploadMsg('')
    const result = await uploadAndTrainDocument(RAG_ID, file)
    if (result.success) {
      setUploadMsg('Document uploaded successfully')
      await loadDocuments()
    } else {
      setUploadMsg(result?.error ?? 'Upload failed')
    }
    setUploading(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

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
            <FiBook className="w-5 h-5 text-primary" />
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

      {/* Knowledge Base Section */}
      <div className="border-t border-border/50">
        <button
          onClick={handleKbToggle}
          className="w-full flex items-center justify-between p-3 hover:bg-muted/40 transition-colors text-sm"
        >
          <div className="flex items-center gap-2">
            <FiFile className="w-4 h-4 text-muted-foreground" />
            <span className="font-medium text-foreground/80">Knowledge Base</span>
          </div>
          {kbExpanded ? <FiChevronDown className="w-4 h-4 text-muted-foreground" /> : <FiChevronRight className="w-4 h-4 text-muted-foreground" />}
        </button>
        {kbExpanded && (
          <div className="px-3 pb-3 space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={handleUpload}
              className="hidden"
              id="kb-upload"
            />
            <Button
              variant="outline"
              size="sm"
              className="w-full gap-2 text-xs rounded-xl"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? (
                <span className="flex items-center gap-2">
                  <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Uploading...
                </span>
              ) : (
                <>
                  <FiUpload className="w-3.5 h-3.5" />
                  Upload Document
                </>
              )}
            </Button>
            {uploadMsg && (
              <p className={`text-xs px-1 ${uploadMsg.includes('success') ? 'text-green-600' : 'text-destructive'}`}>
                {uploadMsg}
              </p>
            )}
            {Array.isArray(documents) && documents.length > 0 && (
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {documents.map((doc, i) => (
                  <div key={doc?.id ?? i} className="flex items-center gap-2 text-xs p-1.5 rounded-lg bg-muted/40">
                    <FiFile className="w-3 h-3 text-muted-foreground shrink-0" />
                    <span className="truncate text-foreground/70">{doc?.fileName ?? 'Document'}</span>
                  </div>
                ))}
              </div>
            )}
            <p className="text-[10px] text-muted-foreground">PDF, DOCX, TXT supported</p>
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
