import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(value: string | null | undefined, lang: 'id' | 'en' = 'id') {
  if (!value) return '—'
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatDateTime(value: string | null | undefined, lang: 'id' | 'en' = 'id') {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function formatMoney(value: number | null | undefined, lang: 'id' | 'en' = 'id') {
  return new Intl.NumberFormat(lang === 'id' ? 'id-ID' : 'en-GB', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value ?? 0)
}

export function number(n: number) {
  return new Intl.NumberFormat('id-ID').format(n)
}

export const monthRoman = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']

export function statusTone(status: string): 'neutral' | 'info' | 'success' | 'warning' | 'error' {
  const s = status.toLowerCase()
  if (/draft|rencana|belum/.test(s)) return 'neutral'
  if (/diajukan|menunggu|dipersiapkan|review/.test(s)) return 'info'
  if (/disetujui|aktif|selesai|berlangsung|diterbitkan|berlaku|dilaporkan/.test(s)) return 'success'
  if (/revisi|ditunda|tidak_berlaku/.test(s)) return 'warning'
  if (/dibatalkan|ditolak|dicabut/.test(s)) return 'error'
  return 'neutral'
}

export function translateStatus(status: string, lang: 'id' | 'en') {
  if (lang === 'id') return status
  const map: Record<string, string> = {
    Draft: 'Draft',
    Diajukan: 'Submitted',
    Revisi: 'Revision',
    'Menunggu persetujuan': 'Pending approval',
    Disetujui: 'Approved',
    Aktif: 'Active',
    'Sedang dilaksanakan': 'In progress',
    Selesai: 'Completed',
    Ditunda: 'Postponed',
    Dibatalkan: 'Cancelled',
    Diarsipkan: 'Archived',
    Rencana: 'Planned',
    Dipersiapkan: 'Preparing',
    Berlangsung: 'Ongoing',
    Dilaporkan: 'Reported',
    'belum_diverifikasi': 'Unverified',
    berlaku: 'In force',
    tidak_berlaku: 'Not in force',
    dicabut: 'Revoked',
    diganti: 'Superseded',
  }
  return map[status] ?? status
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function copyText(text: string) {
  await navigator.clipboard.writeText(text)
}

export function initials(name: string | null | undefined) {
  if (!name) return 'S'
  return name
    .replace(/^(Drs?\.|Dra\.|H\.|Hj\.)\s*/g, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

export function safeJsonArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value)
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  }
  return []
}
