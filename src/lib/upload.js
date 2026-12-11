import { supabase } from './supabase'

const MAX_INPUT_BYTES = 12 * 1024 * 1024 // 12MB raw camera photo allowed pre-compression
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024 // 5MB ceiling after optimization
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg']
const BUCKET = 'product-images'

export function validateImageFile(file) {
  if (!ALLOWED.includes(file.type)) {
    return { ok: false, error: 'Solo JPG, PNG o WebP' }
  }
  if (file.size > MAX_INPUT_BYTES) {
    return { ok: false, error: 'Máximo 12 MB por archivo original' }
  }
  return { ok: true }
}

/**
 * Resize and strip EXIF/APP metadata via canvas so mobile browsers never choke on
 * oversized 10MB camera photos or weird color/metadata blocks.
 */
async function optimizeImageForWeb(file, { maxSide = 1400, quality = 0.85 } = {}) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return file

  let bitmap = null
  let objectUrl = null

  try {
    let srcWidth = 0
    let srcHeight = 0
    let drawable = null

    if (typeof createImageBitmap === 'function') {
      bitmap = await createImageBitmap(file)
      srcWidth = bitmap.width
      srcHeight = bitmap.height
      drawable = bitmap
    } else {
      objectUrl = URL.createObjectURL(file)
      const img = await new Promise((resolve, reject) => {
        const el = new Image()
        el.onload = () => resolve(el)
        el.onerror = reject
        el.src = objectUrl
      })
      srcWidth = img.naturalWidth || img.width
      srcHeight = img.naturalHeight || img.height
      drawable = img
    }

    if (!srcWidth || !srcHeight) return file

    const scale = Math.min(1, maxSide / Math.max(srcWidth, srcHeight))
    const targetW = Math.max(1, Math.round(srcWidth * scale))
    const targetH = Math.max(1, Math.round(srcHeight * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetW
    canvas.height = targetH
    const ctx = canvas.getContext('2d')
    if (!ctx) return file

    // Keep alpha for PNG/WebP logos or transparent cutouts; flatten JPEG nicely
    const keepAlpha = file.type === 'image/png' || file.type === 'image/webp'
    if (!keepAlpha) {
      ctx.fillStyle = '#FFFFFF'
      ctx.fillRect(0, 0, targetW, targetH)
    }

    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(drawable, 0, 0, targetW, targetH)

    // WebP gives smaller lossless/alpha output; JPEG is universal baseline sRGB
    const targetMime =
      file.type === 'image/png'
        ? 'image/webp'
        : file.type === 'image/webp'
          ? 'image/webp'
          : 'image/jpeg'

    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, targetMime, quality)
    )

    if (!blob) return file
    // Only keep fallback original if original was already smaller AND within max dimensions
    if (blob.size >= file.size && scale === 1 && file.size <= 350 * 1024) {
      return file
    }

    const ext = targetMime === 'image/webp' ? 'webp' : 'jpg'
    const baseName = (file.name || 'image').replace(/\.[^.]+$/, '')
    return new File([blob], `${baseName}.${ext}`, { type: targetMime })
  } catch {
    return file
  } finally {
    if (bitmap && typeof bitmap.close === 'function') {
      try {
        bitmap.close()
      } catch {
        // ignore
      }
    }
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl)
    }
  }
}

/** Upload one file to product-images bucket; returns public URL */
export async function uploadProductImage(file, productKey = 'tmp') {
  const check = validateImageFile(file)
  if (!check.ok) throw new Error(check.error)

  const maxSide = productKey === 'brand' ? 512 : 1400
  const optimized = await optimizeImageForWeb(file, { maxSide, quality: 0.85 })
  if (optimized.size > MAX_UPLOAD_BYTES) {
    throw new Error('Imagen demasiado pesada tras optimizar (máx. 5 MB)')
  }

  const ext = optimized.name.split('.').pop()?.toLowerCase() || 'jpg'
  const safeKey = String(productKey || 'tmp').replace(/[^a-zA-Z0-9_-]/g, '') || 'tmp'
  const path = `${safeKey}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`

  const { error } = await supabase.storage.from(BUCKET).upload(path, optimized, {
    cacheControl: '31536000',
    upsert: false,
    contentType: optimized.type,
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
