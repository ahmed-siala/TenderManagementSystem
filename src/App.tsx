import { Navigate, Route, Routes } from 'react-router-dom'

import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import UsersPage from './pages/UsersPage'
import OpportunitiesPage from './pages/OpportunitiesPage'
import QuotesPage from './pages/QuotesPage'
import OrdersPage from './pages/OrdersPage'
import ProjectsPage from './pages/ProjectsPage'
import ProcurementRequestsPage from './pages/ProcurementRequestsPage'
import PurchaseOrdersPage from './pages/PurchaseOrdersPage'
import StockEntriesPage from './pages/StockEntriesPage'
import TransfersPage from './pages/TransfersPage'
import ProcurementValidationsPage from './pages/ProcurementValidationsPage'
import ExecutionsPage from './pages/ExecutionsPage'
import InvoicesPage from './pages/InvoicesPage'
import VerificationPage from './pages/VerificationPage'

import { ProtectedRoute } from './routes/ProtectedRoute'
import { AppLayout } from './layouts/AppLayout'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>

          <Route index element={<DashboardPage />} />

          <Route path="users" element={<UsersPage />} />
          <Route path="opportunities" element={<OpportunitiesPage />} />
          <Route path="quotes" element={<QuotesPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="projects" element={<ProjectsPage />} />

          <Route
            path="procurement-requests"
            element={<ProcurementRequestsPage />}
          />

          <Route
            path="purchase-orders"
            element={<PurchaseOrdersPage />}
          />

          <Route
            path="stock-entries"
            element={<StockEntriesPage />}
          />

          <Route
            path="transfers"
            element={<TransfersPage />}
          />

          <Route
            path="procurement-validations"
            element={<ProcurementValidationsPage />}
          />

          {/* NEW ROUTE */}
          <Route
            path="verification"
            element={<VerificationPage />}
          />

          <Route
            path="executions"
            element={<ExecutionsPage />}
          />

          <Route
            path="invoices"
            element={<InvoicesPage />}
          />

        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}