import { useEffect } from 'react'
import { LANDLINE_NUMBER, VERIFIED_MAPS_URL } from './config'

function upsertMeta(selector, attrName, attrVal, content) {
  if (typeof document === 'undefined' || !content) return
  let el = document.head.querySelector(selector)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attrName, attrVal)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function upsertLink(rel, href) {
  if (typeof document === 'undefined' || !href) return
  let el = document.head.querySelector(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

export function buildFurnitureStoreSchema(business, origin = '') {
  const brand = business?.business_name || 'Beds & Sofas Spain'
  const base = origin || (typeof window !== 'undefined' ? window.location.origin : 'https://bedsandsofas.es')
  return {
    '@context': 'https://schema.org',
    '@type': 'FurnitureStore',
    name: brand,
    url: base,
    image: `${base}/pwa-512x512.png`,
    telephone: business?.phone || LANDLINE_NUMBER,
    address: {
      '@type': 'PostalAddress',
      streetAddress: business?.address_line || 'C. Maestro Torralba, Local 3 & 9, Centro Comercial Zeniamar',
      addressLocality: 'La Zenia, Orihuela Costa',
      addressRegion: 'Alicante',
      postalCode: business?.postal_code || '03189',
      addressCountry: 'ES',
    },
    hasMap: business?.maps_url || VERIFIED_MAPS_URL,
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        opens: '09:00',
        closes: '18:00',
      },
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Saturday'],
        opens: '10:00',
        closes: '14:00',
      },
    ],
  }
}

export function usePageSeo({ title, description, canonicalPath = '/', image, jsonLd = null }) {
  useEffect(() => {
    if (typeof document === 'undefined') return
    const origin = window.location.origin
    const canonical = `${origin}${canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`}`
    const fullTitle = title || 'Beds & Sofas Spain · La Zenia, Alicante'
    const desc =
      description ||
      'Showroom de camas, colchones y sofás en Centro Comercial Zeniamar, La Zenia, Alicante.'
    const ogImage = image || `${origin}/pwa-512x512.png`

    document.title = fullTitle
    upsertMeta('meta[name="description"]', 'name', 'description', desc)
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', fullTitle)
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', desc)
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', canonical)
    upsertMeta('meta[property="og:image"]', 'property', 'og:image', ogImage)
    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', fullTitle)
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', desc)
    upsertLink('canonical', canonical)

    const existing = document.getElementById('bs-jsonld')
    if (jsonLd) {
      const script = existing || document.createElement('script')
      script.id = 'bs-jsonld'
      script.type = 'application/ld+json'
      script.textContent = JSON.stringify(jsonLd)
      if (!existing) document.head.appendChild(script)
    } else if (existing) {
      existing.remove()
    }
  }, [title, description, canonicalPath, image, jsonLd])
}
