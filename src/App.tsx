import { useEffect, useRef } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import OrderNotice from './components/OrderNotice'
import CartPage from './pages/CartPage'
import ItemsPage from './pages/ItemsPage'
import NotFoundPage from './pages/NotFoundPage'
import OrderConfirmationPage from './pages/OrderConfirmationPage'
import OrdersPage from './pages/OrdersPage'

const navLinkClass =
  'flex min-h-11 items-center rounded px-3 py-2 font-medium hover:bg-amber-800 focus-visible:outline-white aria-[current=page]:bg-white aria-[current=page]:text-amber-900'

export default function App() {
  const mainRef = useRef<HTMLElement>(null)
  const { pathname } = useLocation()
  const lastPathname = useRef(pathname)

  useEffect(() => {
    if (lastPathname.current === pathname) return
    lastPathname.current = pathname
    mainRef.current?.querySelector('h1')?.focus()
  }, [pathname])

  return (
    <>
      <a
        href="#main"
        onClick={(event) => {
          event.preventDefault()
          mainRef.current?.focus()
        }}
        className="sr-only rounded bg-white font-medium text-amber-900 focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:px-4 focus:py-2.5 focus-visible:outline-white"
      >
        Skip to main content
      </a>
      <header className="bg-amber-900 text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <p className="text-lg font-semibold">TDB Prasadam</p>
          <nav aria-label="Main" className="flex gap-1">
            <NavLink to="/" end className={navLinkClass}>
              Items
            </NavLink>
            <NavLink to="/orders" className={navLinkClass}>
              Orders
            </NavLink>
          </nav>
        </div>
      </header>
      <main ref={mainRef} id="main" tabIndex={-1} className="mx-auto max-w-5xl px-4 py-6">
        <OrderNotice />
        <Routes>
          <Route path="/" element={<ItemsPage />} />
          <Route path="/cart/:templeId" element={<CartPage />} />
          <Route path="/order-confirmation" element={<OrderConfirmationPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </>
  )
}
