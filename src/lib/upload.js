import { supabase } from './supabase'

const MAX_BYTES = 5 * 1024 * 1024 // 5MB
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg']

export function validateImageFile(file) {
  if (!ALLOWED.includes(file.type)) {
    return { ok: false, error: 'Only JPG, PNG or WebP' }
  }
  if (file.size > MAX_BYTES) {
    return { ok: false, error: 'Max 5MB per image' }
  }
  return { ok: true }
}

/** Upload one file to product-images bucket; returns public URL */
export async function uploadProductImage(file, productKey = 'tmp') {
  const check = validateImageFile(file)
  if (!check.ok) throw new Error(check.error)

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const path = `${productKey}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`

  const { error } = await supabase.storage.from('product-images').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  })
  if (error) throw error

  const { data } = supabase.storage.from('product-images').getPublicUrl(path)
  return data.publicUrl
}

/** Upload many; returns { urls, errors } */
export async function uploadProductImages(files, productKey = 'tmp', onProgress) {
  const urls = []
  const errors = []
  const list = Array.from(files || [])
  for (let i = 0; i < list.length; i++) {
    try {
      const url = await uploadProductImage(list[i], productKey)
      urls.push(url)
    } catch (e) {
      errors.push({ name: list[i].name, error: e.message })
    }
    onProgress?.(i + 1, list.length)
  }
  return { urls, errors }
}
