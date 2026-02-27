'use client'

import React, { useState } from 'react'
import { FiChevronDown, FiChevronRight, FiCopy, FiCheck, FiLayers, FiDatabase, FiTool, FiZap, FiCpu, FiGrid } from 'react-icons/fi'
// PatternBadge is defined below as a custom component
import { copyToClipboard } from '@/lib/clipboard'

interface ParsedRecommendation {
  recommendation: string
  architecture_pattern: string
  summary: string
}

interface RecommendationCardProps {
  data: ParsedRecommendation
}

function PatternBadge({ pattern }: { pattern: string }) {
  const p = (pattern ?? '').toLowerCase()
  let colorClasses = 'bg-slate-100 text-slate-700 border-slate-200'
  let icon = <FiCpu className="w-3.5 h-3.5" />

  if (p.includes('single')) {
    colorClasses = 'bg-emerald-50 text-emerald-700 border-emerald-200'
    icon = <FiCpu className="w-3.5 h-3.5" />
  } else if (p.includes('manager') || p.includes('subagent') || p.includes('sub-agent')) {
    colorClasses = 'bg-blue-50 text-blue-700 border-blue-200'
    icon = <FiGrid className="w-3.5 h-3.5" />
  } else if (p.includes('hybrid')) {
    colorClasses = 'bg-purple-50 text-purple-700 border-purple-200'
    icon = <FiLayers className="w-3.5 h-3.5" />
  } else if (p.includes('independent')) {
    colorClasses = 'bg-orange-50 text-orange-700 border-orange-200'
    icon = <FiZap className="w-3.5 h-3.5" />
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold border ${colorClasses}`}>
      {icon}
      {pattern || 'Unknown Pattern'}
    </span>
  )
}

interface Section {
  title: string
  content: string
  icon: React.ReactNode
}

function parseSectionsFromMarkdown(md: string): Section[] {
  if (!md) return []
  const sections: Section[] = []
  const lines = md.split('\n')
  let currentTitle = ''
  let currentContent: string[] = []

  const iconMap: Record<string, React.ReactNode> = {
    'architecture': <FiLayers className="w-4 h-4" />,
    'pattern': <FiLayers className="w-4 h-4" />,
    'agent': <FiCpu className="w-4 h-4" />,
    'knowledge': <FiDatabase className="w-4 h-4" />,
    'tool': <FiTool className="w-4 h-4" />,
    'connector': <FiTool className="w-4 h-4" />,
    'reason': <FiZap className="w-4 h-4" />,
    'model': <FiCpu className="w-4 h-4" />,
    'workflow': <FiGrid className="w-4 h-4" />,
    'summary': <FiLayers className="w-4 h-4" />,
    'recommend': <FiZap className="w-4 h-4" />,
    'overview': <FiGrid className="w-4 h-4" />,
    'config': <FiTool className="w-4 h-4" />,
  }

  const getIcon = (title: string): React.ReactNode => {
    const lower = title.toLowerCase()
    for (const [key, icon] of Object.entries(iconMap)) {
      if (lower.includes(key)) return icon
    }
    return <FiLayers className="w-4 h-4" />
  }

  for (const line of lines) {
    const h2Match = line.match(/^##\s+(.+)/)
    const h3Match = line.match(/^###\s+(.+)/)
    const headerMatch = h2Match || h3Match

    if (headerMatch) {
      if (currentTitle) {
        sections.push({
          title: currentTitle,
          content: currentContent.join('\n').trim(),
          icon: getIcon(currentTitle),
        })
      }
      currentTitle = headerMatch[1].replace(/\*\*/g, '').trim()
      currentContent = []
    } else {
      currentContent.push(line)
    }
  }

  if (currentTitle) {
    sections.push({
      title: currentTitle,
      content: currentContent.join('\n').trim(),
      icon: getIcon(currentTitle),
    })
  }

  // If no sections found, treat the whole thing as one section
  if (sections.length === 0 && md.trim()) {
    sections.push({
      title: 'Recommendation',
      content: md.trim(),
      icon: <FiLayers className="w-4 h-4" />,
    })
  }

  return sections
}

function renderTable(tableStr: string) {
  const rows = tableStr.split('\n').filter((r) => r.trim().startsWith('|'))
  if (rows.length < 2) return null

  const parseRow = (row: string) =>
    row
      .split('|')
      .filter((c) => c.trim() !== '')
      .map((c) => c.trim())

  const headerCells = parseRow(rows[0])
  // Skip separator row (row[1] with dashes)
  const bodyRows = rows.slice(2).map(parseRow)

  return (
    <div className="overflow-x-auto my-3 rounded-xl border border-border/50">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-muted/50">
            {headerCells.map((cell, i) => (
              <th key={i} className="text-left px-4 py-2.5 font-semibold text-foreground/80 text-xs uppercase tracking-wider">
                {formatInlineText(cell)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {bodyRows.map((row, ri) => (
            <tr key={ri} className="border-t border-border/30 hover:bg-muted/20 transition-colors">
              {row.map((cell, ci) => (
                <td key={ci} className="px-4 py-2.5 text-foreground/70">
                  {formatInlineText(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function formatInlineText(text: string): React.ReactNode {
  if (!text) return null
  // Handle **bold**, `code`, and [link](url)
  const parts: React.ReactNode[] = []
  let remaining = text
  let keyIdx = 0

  while (remaining.length > 0) {
    // Bold
    const boldMatch = remaining.match(/\*\*(.+?)\*\*/)
    // Code
    const codeMatch = remaining.match(/`(.+?)`/)
    // Link
    const linkMatch = remaining.match(/\[(.+?)\]\((.+?)\)/)

    const matches: Array<{ type: string; match: RegExpMatchArray; index: number }> = []
    if (boldMatch?.index !== undefined) matches.push({ type: 'bold', match: boldMatch, index: boldMatch.index })
    if (codeMatch?.index !== undefined) matches.push({ type: 'code', match: codeMatch, index: codeMatch.index })
    if (linkMatch?.index !== undefined) matches.push({ type: 'link', match: linkMatch, index: linkMatch.index })

    if (matches.length === 0) {
      parts.push(remaining)
      break
    }

    matches.sort((a, b) => a.index - b.index)
    const first = matches[0]

    if (first.index > 0) {
      parts.push(remaining.slice(0, first.index))
    }

    if (first.type === 'bold') {
      parts.push(<strong key={keyIdx++} className="font-semibold text-foreground">{first.match[1]}</strong>)
    } else if (first.type === 'code') {
      parts.push(<code key={keyIdx++} className="px-1.5 py-0.5 bg-muted rounded text-xs font-mono text-foreground/80">{first.match[1]}</code>)
    } else if (first.type === 'link') {
      parts.push(<a key={keyIdx++} href={first.match[2]} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">{first.match[1]}</a>)
    }

    remaining = remaining.slice(first.index + first.match[0].length)
  }

  return <>{parts}</>
}

function renderMarkdownContent(text: string) {
  if (!text) return null
  const lines = text.split('\n')
  const elements: React.ReactNode[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    // Check for table start
    if (line.trim().startsWith('|')) {
      const tableLines: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i])
        i++
      }
      const table = renderTable(tableLines.join('\n'))
      if (table) {
        elements.push(<React.Fragment key={i}>{table}</React.Fragment>)
      }
      continue
    }

    // Code block
    if (line.trim().startsWith('```')) {
      const codeLines: string[] = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i])
        i++
      }
      i++ // skip closing ```
      elements.push(
        <pre key={i} className="bg-slate-800 text-slate-100 rounded-xl p-4 my-3 text-sm font-mono overflow-x-auto">
          <code>{codeLines.join('\n')}</code>
        </pre>
      )
      continue
    }

    // H4
    if (line.startsWith('#### ')) {
      elements.push(<h4 key={i} className="font-semibold text-sm mt-3 mb-1.5 text-foreground/90">{formatInlineText(line.slice(5))}</h4>)
      i++
      continue
    }

    // Bullet list
    if (line.startsWith('- ') || line.startsWith('* ')) {
      elements.push(
        <li key={i} className="ml-4 list-disc text-sm text-foreground/70 leading-relaxed">
          {formatInlineText(line.slice(2))}
        </li>
      )
      i++
      continue
    }

    // Numbered list
    if (/^\d+\.\s/.test(line)) {
      elements.push(
        <li key={i} className="ml-4 list-decimal text-sm text-foreground/70 leading-relaxed">
          {formatInlineText(line.replace(/^\d+\.\s/, ''))}
        </li>
      )
      i++
      continue
    }

    // Empty line
    if (!line.trim()) {
      elements.push(<div key={i} className="h-1.5" />)
      i++
      continue
    }

    // Regular paragraph
    elements.push(
      <p key={i} className="text-sm text-foreground/70 leading-relaxed">
        {formatInlineText(line)}
      </p>
    )
    i++
  }

  return <div className="space-y-1">{elements}</div>
}

function CollapsibleSection({ section, defaultOpen }: { section: Section; defaultOpen: boolean }) {
  const [isOpen, setIsOpen] = useState(defaultOpen)

  return (
    <div className="border border-border/40 rounded-xl overflow-hidden bg-white/40">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/30 transition-colors text-left"
      >
        <span className="text-primary/70">{section.icon}</span>
        <span className="flex-1 font-medium text-sm text-foreground">{section.title}</span>
        {isOpen ? <FiChevronDown className="w-4 h-4 text-muted-foreground" /> : <FiChevronRight className="w-4 h-4 text-muted-foreground" />}
      </button>
      {isOpen && (
        <div className="px-4 pb-4 pt-1 border-t border-border/30">
          {renderMarkdownContent(section.content)}
        </div>
      )}
    </div>
  )
}

export default function RecommendationCard({ data }: RecommendationCardProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    const text = `Architecture Pattern: ${data?.architecture_pattern ?? 'N/A'}\n\nSummary: ${data?.summary ?? 'N/A'}\n\n${data?.recommendation ?? ''}`
    const success = await copyToClipboard(text)
    if (success) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const sections = parseSectionsFromMarkdown(data?.recommendation ?? '')

  return (
    <div className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18] shadow-md rounded-[0.875rem] overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-border/30 flex items-start justify-between gap-3">
        <div className="space-y-2 flex-1">
          <PatternBadge pattern={data?.architecture_pattern ?? ''} />
          {data?.summary && (
            <p className="text-sm text-foreground/60 leading-relaxed">{data.summary}</p>
          )}
        </div>
        <button
          onClick={handleCopy}
          className="p-2 rounded-lg hover:bg-muted/50 transition-colors text-muted-foreground hover:text-foreground shrink-0"
          title="Copy recommendation"
        >
          {copied ? <FiCheck className="w-4 h-4 text-green-600" /> : <FiCopy className="w-4 h-4" />}
        </button>
      </div>

      {/* Sections */}
      <div className="p-4 space-y-2">
        {sections.map((section, idx) => (
          <CollapsibleSection key={idx} section={section} defaultOpen={idx < 2} />
        ))}
      </div>
    </div>
  )
}
