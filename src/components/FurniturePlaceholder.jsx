export default function FurniturePlaceholder({ category = 'muebles', title = '', subtitle = '', className = '' }) {
  const cat = String(category || '').toLowerCase()

  const renderIllustration = () => {
    if (cat === 'camas' || cat === 'beds') {
      return (
        <svg viewBox="0 0 240 160" className="w-3/5 max-w-[180px] text-oak-500/80" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M32 108V54c0-4 3-7 7-7h162c4 0 7 3 7 7v54" />
          <path d="M24 108h192v18H24z" />
          <path d="M36 126v14M204 126v14" />
          <rect x="48" y="64" width="64" height="24" rx="4" />
          <rect x="128" y="64" width="64" height="24" rx="4" />
          <path d="M32 92h176" />
        </svg>
      )
    }

    if (cat === 'colchones' || cat === 'mattresses') {
      return (
        <svg viewBox="0 0 240 160" className="w-3/5 max-w-[180px] text-oak-500/80" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M32 82l30-26h116l30 26v30H32V82z" />
          <path d="M32 94h176" />
          <path d="M62 56l20 26M120 56v26M178 56l-20 26" opacity="0.5" />
          <path d="M46 103h18M111 103h18M176 103h18" opacity="0.7" />
        </svg>
      )
    }

    if (cat === 'sofas' || cat === 'sofás') {
      return (
        <svg viewBox="0 0 240 160" className="w-3/5 max-w-[180px] text-oak-500/80" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M42 94V62c0-5 4-9 9-9h138c5 0 9 4 9 9v32" />
          <path d="M26 84c0-5 4-9 9-9h11c5 0 9 4 9 9v32H26V84z" />
          <path d="M185 84c0-5 4-9 9-9h11c5 0 9 4 9 9v32h-29V84z" />
          <path d="M55 96h130v20H55z" />
          <path d="M98 96V73M142 96V73" opacity="0.55" />
          <path d="M38 116v16M202 116v16" />
        </svg>
      )
    }

    return (
      <svg viewBox="0 0 240 160" className="w-3/5 max-w-[180px] text-oak-500/80" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="28" y="60" width="184" height="52" rx="2" />
        <path d="M28 70h184M89 70v42M151 70v42" />
        <path d="M40 112v22M200 112v22" />
        <path d="M54 78h14M113 78h14M172 78h14" />
      </svg>
    )
  }

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center p-6 text-center select-none bg-gradient-to-b from-linen-100 to-linen-200 ${className}`}
    >
      {renderIllustration()}
      <div className="mt-3 space-y-1 max-w-[85%]">
        {title && (
          <p className="font-display text-sm sm:text-base font-medium text-oak-800 line-clamp-1">
            {title}
          </p>
        )}
        {subtitle && (
          <p className="text-[11px] uppercase tracking-wider text-oak-500">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  )
}
