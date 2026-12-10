import { Link } from 'react-router-dom'
import { X, Minus, Plus, Trash2, ArrowRight, ShoppingCart, WifiOff } from 'lucide-react'
import { useStore } from '../lib/store'
import { formatPrice } from '../lib/products'
import FurniturePlaceholder from './FurniturePlaceholder'

export default function CartDrawer() {
  const {
    cart,
    cartCount,
    cartTotal,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateQty,
    removeFromCart,
    lang,
    isOnline,
  } = useStore()

  if (!cartDrawerOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      <div
        className="fixed inset-0 bg-oak-900/45 backdrop-blur-[2px] transition-opacity"
        onClick={() => setCartDrawerOpen(false)}
      />

      <aside className="relative z-10 w-full max-w-md bg-white h-full flex flex-col border-l border-oak-200 shadow-lift">
        <div className="px-5 h-16 border-b border-oak-200/80 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <ShoppingCart className="w-4 h-4 text-oak-800" />
            <h2 id="cart-drawer-title" className="font-display text-xl font-semibold text-oak-900">
              {lang === 'es' ? 'Carrito' : 'Cart'}
            </h2>
            <span className="text-xs text-oak-500 tabular-nums">({cartCount})</span>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            className="p-2 rounded-md text-oak-600 hover:bg-linen-200 hover:text-oak-900 min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label={lang === 'es' ? 'Cerrar carrito' : 'Close cart'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!isOnline && (
          <div className="bg-amber-50 border-b border-amber-200 px-5 py-2.5 text-xs text-amber-950 flex items-center gap-2">
            <WifiOff className="w-3.5 h-3.5 shrink-0 text-amber-700" />
            <span>
              {lang === 'es'
                ? 'Sin conexión — precios y stock se verifican al reconectar.'
                : 'Offline — live prices & stock verify on reconnect.'}
            </span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <div className="w-14 h-14 rounded-md bg-linen-200 flex items-center justify-center text-oak-500">
                <ShoppingCart className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="font-display text-xl font-semibold text-oak-900">
                  {lang === 'es' ? 'Tu carrito está vacío' : 'Your cart is empty'}
                </p>
                <p className="text-sm text-oak-500 max-w-xs">
                  {lang === 'es'
                    ? 'Explora nuestras camas, colchones y sofás para añadir piezas.'
                    : 'Browse our beds, mattresses and sofas to add pieces.'}
                </p>
              </div>
              <Link
                to="/shop"
                onClick={() => setCartDrawerOpen(false)}
                className="btn-primary text-sm"
              >
                {lang === 'es' ? 'Explorar catálogo' : 'Explore catalogue'}
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-oak-100">
              {cart.map((item) => {
                const title = lang === 'es' && item.nameEs ? item.nameEs : item.name
                return (
                  <li key={item.key} className="py-4 flex gap-3.5 items-start">
                    <Link
                      to={`/product/${item.id}`}
                      onClick={() => setCartDrawerOpen(false)}
                      className="w-20 h-20 rounded-md bg-linen-200 overflow-hidden shrink-0 block border border-oak-100"
                    >
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <FurniturePlaceholder className="!p-2" />
                      )}
                    </Link>

                    <div className="flex-1 min-w-0">
                      <Link
                        to={`/product/${item.id}`}
                        onClick={() => setCartDrawerOpen(false)}
                        className="font-display text-base font-semibold text-oak-900 hover:underline line-clamp-1"
                      >
                        {title}
                      </Link>
                      {(item.color || item.size) && (
                        <p className="text-xs text-oak-500 mt-0.5 line-clamp-1">
                          {[item.color, item.size].filter(Boolean).join(' · ')}
                        </p>
                      )}
                      <p className="text-sm font-semibold text-oak-900 mt-1 tabular-nums">
                        {isOnline
                          ? formatPrice(item.price * item.qty)
                          : lang === 'es'
                            ? 'Verificación online'
                            : 'Online verify'}
                        {isOnline && item.qty > 1 && (
                          <span className="text-xs font-normal text-oak-500 ml-1.5">
                            ({formatPrice(item.price)}/{lang === 'es' ? 'ud' : 'ea'})
                          </span>
                        )}
                      </p>

                      <div className="flex items-center gap-2 mt-2.5">
                        <div className="inline-flex items-center border border-oak-200 rounded-md bg-white">
                          <button
                            type="button"
                            onClick={() => updateQty(item.key, item.qty - 1)}
                            className="p-1.5 min-h-[34px] min-w-[34px] flex items-center justify-center text-oak-700 hover:bg-linen-100"
                            aria-label={lang === 'es' ? 'Reducir cantidad' : 'Decrease quantity'}
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center text-xs font-medium tabular-nums">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.key, item.qty + 1)}
                            className="p-1.5 min-h-[34px] min-w-[34px] flex items-center justify-center text-oak-700 hover:bg-linen-100"
                            aria-label={lang === 'es' ? 'Aumentar cantidad' : 'Increase quantity'}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeFromCart(item.key)}
                          className="ml-auto p-1.5 text-oak-400 hover:text-red-700 rounded-md min-h-[34px] min-w-[34px] flex items-center justify-center"
                          aria-label={lang === 'es' ? 'Eliminar' : 'Remove'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-oak-200 p-5 bg-linen-100/70 space-y-3 shrink-0">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-oak-600">
                {lang === 'es' ? 'Total estimado' : 'Estimated total'}
              </span>
              <span className="font-display text-2xl font-semibold text-oak-900 tabular-nums">
                {isOnline ? formatPrice(cartTotal) : '—'}
              </span>
            </div>
            <p className="text-xs text-oak-500">
              {lang === 'es'
                ? 'Entrega local en La Zenia y Costa Blanca coordinada tras confirmar tu solicitud.'
                : 'Local delivery in La Zenia & Costa Blanca coordinated upon order confirmation.'}
            </p>
            <Link
              to="/cart"
              onClick={() => setCartDrawerOpen(false)}
              className="btn-primary w-full"
            >
              {lang === 'es' ? 'Finalizar pedido por WhatsApp' : 'Checkout with WhatsApp'}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </aside>
    </div>
  )
}
