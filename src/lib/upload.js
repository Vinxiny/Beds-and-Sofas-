import { supabase } from './supabase'

const MAX_BYTES = 5 * 1024 * 1024 // 5MB
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg']
const BUCKET = 'product-images'

export function validateImageFile(file) {
  if (!ALLOWED.includes(file.type)) {
    return { ok: false, error: 'Solo JPG, PNG o WebP' }
  }
  if (file.size > MAX_BYTES) {
    return { ok: false, error: 'Máximo 5 MB por imagen' }
  }
  return { ok: true }
}

/** Upload one file to product-images bucket; returns public URL */
export async function uploadProductImage(file, productKey = 'tmp') {
  const check = validateImageFile(file)
  if (!check.ok) throw new Error(check.error)

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const safeKey = String(productKey || 'tmp').replace(/[^a-zA-Z0-9_-]/g, '') || 'tmp'
  const path = `${safeKey}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`

  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  })
  if (error) throw error

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path)
  return data.publicUrl
}

/** Upload store logo to product-images/brand */
export async function uploadBrandLogo(file) {
  return uploadProductImage(file, 'brand')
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

/**
 * Remove a file from product-images storage ONLY if it belongs to this project's bucket
 * and is not referenced by any remaining product_images row.
 */
export async function removeUnusedStorageImage(publicUrl) {
  if (!publicUrl || !publicUrl.includes(`/storage/v1/object/public/${BUCKET}/`)) return
  const path = publicUrl.split(`/storage/v1/object/public/${BUCKET}/`)[1]
  if (!path) return

  const { count } = await supabase
    .from('product_images')
    .select('id', { count: 'exact', head: true })
    .eq('url', publicUrl)

  if ((count ?? 0) === 0) {
    await supabase.storage.from(BUCKET).remove([decodeURIComponent(path)])
  }
}
