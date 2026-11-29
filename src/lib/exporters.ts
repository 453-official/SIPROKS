import {
  AlignmentType, Document, HeadingLevel, Packer, Paragraph, Table, TableCell, TableRow,
  TextRun, WidthType,
} from 'docx'
import * as XLSX from 'xlsx'
import type { DocContext } from './documentData'
import { resolvePlaceholders } from './documentData'
import type { DocumentTemplate, TemplateSection } from './types'
import { downloadBlob } from './utils'

function para(text: string, opts: { bold?: boolean; heading?: boolean; align?: typeof AlignmentType[keyof typeof AlignmentType] } = {}) {
  return new Paragraph({
    text,
    heading: opts.heading ? HeadingLevel.HEADING_2 : undefined,
    alignment: opts.align,
    spacing: { after: 120 },
    children: [new TextRun({ text, bold: opts.bold })],
  })
}

function tableFrom(section: TemplateSection, ctx: DocContext) {
  const rows = (ctx[section.source ?? ''] as Record<string, unknown>[] | undefined) ?? []
  const columns = section.columns?.length ? section.columns : rows.length ? Object.keys(rows[0]) : ['No', 'Uraian', 'Keterangan']
  const header = new TableRow({
    children: columns.map((c) => new TableCell({ children: [new Paragraph({ text: c, children: [new TextRun({ text: c, bold: true })] })] })),
  })
  const body = rows.map((row) => new TableRow({
    children: columns.map((c) => new TableCell({
      children: [new Paragraph({ text: String(row[c.toLowerCase()] ?? '') })],
    })),
  }))
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [header, ...body, ...(section.source === 'daftar_hadir' ? Array.from({ length: 6 }).map(() => new TableRow({ children: columns.map(() => new TableCell({ children: [new Paragraph({ text: '' })] })) })) : [])],
  })
}

export async function exportDocx(
  filename: string,
  template: DocumentTemplate | null,
  sections: TemplateSection[],
  ctx: DocContext,
  documentNumber?: string | null,
) {
  const children: (Paragraph | Table)[] = []
  if (template?.show_letterhead !== false) {
    children.push(para(String(ctx.nama_yayasan ?? ''), { align: AlignmentType.CENTER }))
    children.push(para(String(ctx.nama_sekolah ?? ''), { bold: true, align: AlignmentType.CENTER }))
    children.push(para(String(ctx.alamat_sekolah ?? ''), { align: AlignmentType.CENTER }))
  }
  if (documentNumber) children.push(para(`Nomor: ${documentNumber}`, { align: AlignmentType.RIGHT }))

  for (const section of sections) {
    const content = resolvePlaceholders(section.content ?? '', ctx)
    const title = section.title ? resolvePlaceholders(section.title, ctx) : ''
    if (title) children.push(para(title, { bold: true, heading: section.type !== 'signature' }))
    if (section.type === 'table' || section.type === 'budget_table') {
      children.push(tableFrom(section, ctx))
    } else if (section.type === 'list') {
      for (const item of section.items ?? []) children.push(para(resolvePlaceholders(item, ctx)))
    } else if (content) {
      children.push(para(content, {
        bold: ['heading', 'cover'].includes(section.type),
        align: ['heading', 'cover', 'signature'].includes(section.type) ? AlignmentType.CENTER : undefined,
      }))
    }
  }

  const doc = new Document({
    sections: [{
      properties: {
        page: {
          margin: template ? {
            top: template.margins.top * 56.7,
            right: template.margins.right * 56.7,
            bottom: template.margins.bottom * 56.7,
            left: template.margins.left * 56.7,
          } : undefined,
        },
      },
      children,
    }],
  })
  const blob = await Packer.toBlob(doc)
  downloadBlob(blob, `${filename}.docx`)
}

export function exportXlsx(filename: string, sections: TemplateSection[], ctx: DocContext) {
  const workbook = XLSX.utils.book_new()
  let count = 0
  for (const section of sections) {
    if (!['table', 'budget_table'].includes(section.type)) continue
    const rows = (ctx[section.source ?? ''] as Record<string, unknown>[] | undefined) ?? []
    const columns = section.columns?.length ? section.columns : rows.length ? Object.keys(rows[0]) : []
    if (!columns.length) continue
    const aoa: (string | number)[][] = [
      columns,
      ...rows.map((row) => columns.map((c) => row[c.toLowerCase()] ?? '') as (string | number)[]),
    ]
    const sheet = XLSX.utils.aoa_to_sheet(aoa)
    const name = (section.title ?? section.source ?? `Tabel${++count}`).replace(/[\\/?*\[\]:]/g, '').slice(0, 28) || `Tabel${++count}`
    XLSX.utils.book_append_sheet(workbook, sheet, name)
  }
  if (!workbook.SheetNames.length) {
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([['Tidak ada tabel pada dokumen ini']]), 'Info')
  }
  const output = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer
  downloadBlob(new Blob([output], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${filename}.xlsx`)
}
