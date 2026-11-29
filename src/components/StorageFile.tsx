import { useEffect, useState, type ReactNode } from 'react'
import { ExternalLink, FileText } from 'lucide-react'
import { createSignedUrl, type StorageBucket } from '@/lib/storage'

export function StorageLink({
  bucket, path, children, label, className,
}: {
  bucket: StorageBucket
  path: string | null | undefined
  children?: ReactNode
  label?: string
  className?: string
}) {
  const [url, setUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(Boolean(path))

  useEffect(() => {
    let active = true
    setLoading(Boolean(path))
    void createSignedUrl(bucket, path).then((next) => {
      if (active) { setUrl(next); setLoading(false) }
    })
    return () => { active = false }
  }, [bucket, path])

  if (!path) return <span className="text-slate-400">—</span>
  if (loading) return <span className="text-xs text-slate-400">…</span>
  if (!url) return <span className="text-xs text-red-600" title="Berkas tidak dapat dibuka">Berkas tidak tersedia</span>

  return (
    <a href={url} target="_blank" rel="noreferrer" className={className ?? 'inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline'}>
      {children ?? <><FileText size={13} />{label ?? 'Buka berkas'}<ExternalLink size={11} /></>}
    </a>
  )
}

export function StorageImage({ bucket, path, alt, className }: {
  bucket: StorageBucket
  path: string
  alt: string
  className?: string
}) {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    void createSignedUrl(bucket, path).then((next) => { if (active) setUrl(next) })
    return () => { active = false }
  }, [bucket, path])

  if (!url) return <div className="flex aspect-[4/3] items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400">…</div>
  return <img src={url} alt={alt} className={className ?? 'aspect-[4/3] w-full rounded-lg object-cover'} loading="lazy" />
}
