import { NavLink, Route, Routes } from 'react-router-dom'
import OrderNotice from './components/OrderNotice'
import CartPage from './pages/CartPage'
import ItemsPage from './pages/ItemsPage'
import NotFoundPage from './pages/NotFoundPage'
import OrderConfirmationPage from './pages/OrderConfirmationPage'
import OrdersPage from './pages/OrdersPage'

const navLinkClass =
  'rounded px-3 py-2 font-medium hover:bg-amber-800 focus-visible:outline-white aria-[current=page]:bg-white aria-[current=page]:text-amber-900'

export default function App() {
  return (
    <>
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
      <main className="mx-auto max-w-5xl px-4 py-6">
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
