import type { CSSProperties, ReactNode } from 'react'
import type { DocContext } from '@/lib/documentData'
import type { DocumentTemplate, TemplateSection } from '@/lib/types'
import { resolvePlaceholders } from '@/lib/documentData'

function Editable({ value, onChange, className, style }: { value: string; onChange?: (next: string) => void; className?: string; style?: CSSProperties }) {
  return (
    <div
      contentEditable={Boolean(onChange)}
      suppressContentEditableWarning
      onBlur={onChange ? (e) => onChange(e.currentTarget.innerText) : undefined}
      className={className}
      style={style}
    >
      {value}
    </div>
  )
}

function TableBlock({ section, ctx }: { section: TemplateSection; ctx: DocContext }) {
  const rows = (ctx[section.source ?? ''] as Record<string, unknown>[] | undefined) ?? []
  const columns = section.columns?.length ? section.columns : rows.length ? Object.keys(rows[0]) : ['No', 'Uraian', 'Keterangan']
  const rowCount = section.source === 'daftar_hadir' ? Math.max(rows.length, 8) : rows.length
  return (
    <table className="my-2 w-full border-collapse text-[10pt]">
      <thead>
        <tr>{columns.map((c) => <th key={c} className="border border-black/60 bg-slate-100 px-2 py-1 text-left font-bold">{c}</th>)}</tr>
      </thead>
      <tbody>
        {Array.from({ length: Math.max(rowCount, 1) }).map((_, i) => (
          <tr key={i}>{columns.map((c) => {
            const row = rows[i] as Record<string, unknown> | undefined
            const key = c.toLowerCase()
            const val = row ? (row[key] ?? Object.values(row).find((v) => typeof v === 'number' && Number(v) === i + 1) ?? '') : ''
            return <td key={c} className="h-7 border border-black/60 px-2 py-1 align-top">{String(val ?? '')}</td>
          })}</tr>
        ))}
      </tbody>
    </table>
  )
}

function SectionView({ section, ctx, index, onChange }: { section: TemplateSection; ctx: DocContext; index: number; onChange?: (next: TemplateSection) => void }) {
  const content = section.content ?? ''
  const title = section.title ? resolvePlaceholders(section.title, ctx) : ''
  let body: ReactNode = null

  switch (section.type) {
    case 'cover':
      body = <div className="my-16 text-center"><Editable value={resolvePlaceholders(content, ctx)} onChange={onChange ? (v) => onChange({ ...section, content: v }) : undefined} className="text-[18pt] font-bold uppercase leading-relaxed" /></div>
      break
    case 'heading':
      body = <Editable value={resolvePlaceholders(content, ctx)} onChange={onChange ? (v) => onChange({ ...section, content: v }) : undefined} className="my-4 text-center text-[13pt] font-bold uppercase" />
      break
    case 'text':
      body = <Editable value={resolvePlaceholders(content, ctx)} onChange={onChange ? (v) => onChange({ ...section, content: v }) : undefined} className="my-1 text-[11pt]" />
      break
    case 'paragraph':
      body = (
        <div className="my-3">
          {title && <p className="mb-1 font-bold">{title}</p>}
          <Editable value={resolvePlaceholders(content, ctx)} onChange={onChange ? (v) => onChange({ ...section, content: v }) : undefined} className="text-justify leading-relaxed" style={{ whiteSpace: 'pre-wrap' }} />
        </div>
      )
      break
    case 'list':
      body = (
        <div className="my-3">
          {title && <p className="mb-1 font-bold">{title}</p>}
          {(section.items ?? []).map((item, i) => (
            <Editable key={i} value={resolvePlaceholders(item, ctx)} onChange={onChange ? (v) => { const items = [...(section.items ?? [])]; items[i] = v; onChange({ ...section, items }) } : undefined} className="ml-4 leading-relaxed" />
          ))}
        </div>
      )
      break
    case 'table':
    case 'budget_table':
      body = <div className="my-3">{title && <p className="mb-1 font-bold">{title}</p>}<TableBlock section={section} ctx={ctx} /></div>
      break
    case 'signature':
      body = <Editable value={resolvePlaceholders(content, ctx)} onChange={onChange ? (v) => onChange({ ...section, content: v }) : undefined} className="mt-10 whitespace-pre-line text-right leading-relaxed" />
      break
  }
  return <div key={section.key || index}>{body}</div>
}

export function DocumentPaper({
  template, sections, ctx, onChange, documentNumber,
}: {
  template: DocumentTemplate | null
  sections: TemplateSection[]
  ctx: DocContext
  onChange?: (sections: TemplateSection[]) => void
  documentNumber?: string | null
}) {
  const margins = template?.margins ?? { top: 20, right: 18, bottom: 20, left: 18 }
  const paperStyle: CSSProperties = {
    padding: `${margins.top}mm ${margins.right}mm ${margins.bottom}mm ${margins.left}mm`,
    fontFamily: template?.font_family ?? 'Times New Roman',
    fontSize: `${template?.font_size ?? 12}pt`,
    lineHeight: String(template?.line_spacing ?? 1.15),
    textAlign: 'justify',
  }

  return (
    <div className={`document-paper ${template?.orientation === 'landscape' ? 'landscape' : ''}`} style={paperStyle}>
      {template?.show_letterhead !== false && (
        <div className="mb-6 border-b-[3px] border-double border-black pb-3 text-center">
          <p className="text-[9pt] uppercase tracking-wide">{String(ctx.nama_yayasan ?? '')}</p>
          <p className="text-[15pt] font-bold uppercase">{String(ctx.nama_sekolah ?? '')}</p>
          <p className="text-[9pt]">{String(ctx.alamat_sekolah ?? '')}</p>
        </div>
      )}
      {documentNumber && <p className="mb-3 text-right text-[10pt]">Nomor: {documentNumber}</p>}
      {sections.map((section, i) => (
        <SectionView key={`${section.key}-${i}`} section={section} ctx={ctx} index={i} onChange={onChange ? (next) => { const list = [...sections]; list[i] = next; onChange(list) } : undefined} />
      ))}
      {template?.footer && <div className="mt-10 border-t border-black pt-2 text-center text-[9pt]">{template.footer}</div>}
      {template?.page_number && <div className="mt-2 text-center text-[9pt]">— 1 —</div>}
    </div>
  )
}
