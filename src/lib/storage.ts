import { supabase } from './supabase'

export type StorageBucket = 'activity-photos' | 'activity-documents' | 'transaction-proofs'

const MAX_FILE_SIZE = 10 * 1024 * 1024

export function safeFileName(name: string) {
  return name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g, '_').slice(-120) || 'file'
}

export function makeObjectPath(prefix: string, file: File) {
  const random = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  return `${prefix.replace(/^\/+|\/+$/g, '')}/${random}-${safeFileName(file.name)}`
}

export async function uploadFile(bucket: StorageBucket, path: string, file: File) {
  if (file.size > MAX_FILE_SIZE) {
    return { path: null, error: 'Ukuran berkas maksimal 10 MB.' }
  }
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: file.type || 'application/octet-stream',
    upsert: false,
  })
  return { path: error ? null : path, error: error?.message ?? null }
}

export async function createSignedUrl(bucket: StorageBucket, path: string | null | undefined, expiresIn = 3600) {
  if (!path) return null
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresIn)
  if (error) {
    console.error('Gagal membuat tautan berkas:', error.message)
    return null
  }
  return data?.signedUrl ?? null
}

export async function removeFile(bucket: StorageBucket, path: string | null | undefined) {
  if (!path) return null
  const { error } = await supabase.storage.from(bucket).remove([path])
  return error?.message ?? null
}
