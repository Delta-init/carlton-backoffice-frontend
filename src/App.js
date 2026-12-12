import { lazy, Suspense } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import { Toaster } from "./components/ui/sonner";
import Login from "./pages/Login";
import AuthCallback from "./pages/AuthCallback";
import Layout from "./components/Layout";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider, useTheme } from "./context/ThemeContext";
import { usePermissions } from "./context/usePermissions";
import { ChatNotificationProvider } from "./context/ChatNotificationContext";

// Pages load on demand instead of shipping all of them in the first download.
// After a deploy, a tab that was already open still points at the old chunk
// file names; if one is gone, reload once to pick up the new build rather than
// showing the error screen.
const lazyPage = (load) =>
  lazy(() =>
    load().catch((err) => {
      const key = "chunk_reload_at";
      let last = 0;
      try { last = Number(sessionStorage.getItem(key) || 0); } catch { /* storage blocked */ }
      if (Date.now() - last > 30000) {
        try { sessionStorage.setItem(key, String(Date.now())); } catch { /* storage blocked */ }
        window.location.reload();
        return new Promise(() => {});
      }
      throw err;
    })
  );

const Dashboard = lazyPage(() => import("./pages/Dashboard"));
const Clients = lazyPage(() => import("./pages/Clients"));
const Transactions = lazyPage(() => import("./pages/Transactions"));
const Treasury = lazyPage(() => import("./pages/Treasury"));
const LPAccounts = lazyPage(() => import("./pages/LPAccounts"));
const PSPs = lazyPage(() => import("./pages/PSPs"));
const Vendors = lazyPage(() => import("./pages/Vendors"));
const VendorDashboard = lazyPage(() => import("./pages/VendorDashboard"));
const Partners = lazyPage(() => import("./pages/Partners"));
const PartnerDetail = lazyPage(() => import("./pages/PartnerDetail"));
const Reports = lazyPage(() => import("./pages/Reports"));
const DailyPnL = lazyPage(() => import("./pages/DailyPnL"));
const Settings = lazyPage(() => import("./pages/Settings"));
const RolesPermissions = lazyPage(() => import("./pages/RolesPermissions"));
const AccountantDashboard = lazyPage(() => import("./pages/AccountantDashboard"));
const IncomeExpenses = lazyPage(() => import("./pages/IncomeExpenses"));
const Loans = lazyPage(() => import("./pages/Loans"));
const BorrowerDetail = lazyPage(() => import("./pages/BorrowerDetail"));
const Debts = lazyPage(() => import("./pages/Debts"));
const Billing = lazyPage(() => import("./pages/Billing"));
const Reconciliation = lazyPage(() => import("./pages/Reconciliation"));
const Messages = lazyPage(() => import("./pages/Messages"));
const AuditCompliance = lazyPage(() => import("./pages/AuditCompliance"));
const LogsManagement = lazyPage(() => import("./pages/Logs"));
const ReinstateCenter = lazyPage(() => import("./pages/ReinstateCenter"));
const TransactionRequests = lazyPage(() => import("./pages/TransactionRequests"));
const Profile = lazyPage(() => import("./pages/Profile"));

const PageFallback = () => (
  <div className="min-h-screen flex items-center justify-center text-slate-400 text-sm">Loading...</div>
);

const ProtectedRoute = ({ children, requiredModule }) => {
  const { user, loading } = useAuth();
  const { theme } = useTheme();
  const { canView, loading: permLoading } = usePermissions();
  const location = useLocation();
  const isDark = theme === "dark";

  if (loading || permLoading) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center ${isDark ? "bg-[#0B0C10]" : "bg-[#F8FAFC]"}`}
      >
        <div
          className={`text-lg ${isDark ? "text-[#1FA21B]" : "text-blue-600"}`}
        >
          Loading...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Redirect exchangers away from admin routes
  if (user.role === "vendor" && location.pathname === "/dashboard") {
    return <Navigate to="/vendor-portal" replace />;
  }

  // Permission-based access control
  if (requiredModule && !canView(requiredModule)) {
    if (user.role === "vendor") {
      return <Navigate to="/vendor-portal" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// Smart redirect component based on user role
const RoleBasedRedirect = () => {
  const { user } = useAuth();
  if (user?.role === "vendor") return <Navigate to="/vendor-portal" replace />;
  if (user?.role === "sub_admin") return <Navigate to="/clients" replace />;
  return <Navigate to="/dashboard" replace />;
};

function AppRouter() {
  const location = useLocation();

  // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
  if (location.hash?.includes("session_id=")) {
    return <AuthCallback />;
  }

  return (
    <ChatNotificationProvider>
    <Suspense fallback={<PageFallback />}>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/auth/callback" element={<AuthCallback />} />
      {/* Full-screen chat in its own tab: just the chat, no app sidebar or top bar */}
      <Route
        path="/messages/full"
        element={
          <ProtectedRoute>
            <Messages fullscreen />
          </ProtectedRoute>
        }
      />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<RoleBasedRedirect />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="clients" element={<Clients />} />
        <Route path="transactions" element={<Transactions />} />
        <Route path="transaction-requests" element={<TransactionRequests />} />
        <Route path="treasury" element={<Treasury />} />
        <Route
          path="lp-accounts"
          element={
            <ProtectedRoute requiredModule="lp_management">
              <LPAccounts />
            </ProtectedRoute>
          }
        />
        <Route path="psp" element={<PSPs />} />
        <Route
          path="vendors"
          element={
            <ProtectedRoute requiredModule="exchangers">
              <Vendors />
            </ProtectedRoute>
          }
        />
        <Route path="vendor-portal" element={<VendorDashboard />} />
        <Route path="partners" element={
            <ProtectedRoute requiredModule="partners">
              <Partners />
            </ProtectedRoute>
          } />
        <Route path="partners/:tagId" element={
            <ProtectedRoute requiredModule="partners">
              <PartnerDetail />
            </ProtectedRoute>
          } />
        <Route path="reports" element={<Reports />} />
        <Route path="daily-pnl" element={<DailyPnL />} />
        <Route path="reconciliation" element={<Reconciliation />} />
        <Route path="messages" element={<Messages />} />
        <Route path="settings" element={<Settings />} />
        <Route path="profile" element={<Profile />} />
        <Route
          path="roles"
          element={
            <ProtectedRoute requiredModule="roles">
              <RolesPermissions />
            </ProtectedRoute>
          }
        />


        
        <Route
          path="accountant"
          element={
            <ProtectedRoute requiredModule="transactions">
              <AccountantDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/income-expenses"
          element={
            <ProtectedRoute requiredModule="income_expenses">
              <IncomeExpenses />
            </ProtectedRoute>
          }
        />
        <Route
          path="/loans"
          element={
            <ProtectedRoute requiredModule="loans">
              <Loans />
            </ProtectedRoute>
          }
        />
        <Route
          path="/loans/borrower/:vendorId"
          element={
            <ProtectedRoute requiredModule="loans">
              <BorrowerDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/billing"
          element={
            <ProtectedRoute requiredModule="billing">
              <Billing />
            </ProtectedRoute>
          }
        />
        <Route
          path="/debts"
          element={
            <ProtectedRoute requiredModule="debts">
              <Debts />
            </ProtectedRoute>
          }
        />
        <Route
          path="/audit"
          element={
            <ProtectedRoute requiredModule="audit">
              <AuditCompliance />
            </ProtectedRoute>
          }
        />
        <Route
          path="/logs"
          element={
            <ProtectedRoute requiredModule="logs">
              <LogsManagement />
            </ProtectedRoute>
          }
        />
        <Route path="reinstate" element={<ReinstateCenter />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
    </Suspense>
    </ChatNotificationProvider>
  );
}

function ThemedToaster() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <Toaster
      position="top-right"
      toastOptions={{
        style: {
          background: isDark ? "#141414" : "#FFFFFF",
          color: isDark ? "#fff" : "#1E293B",
          border: isDark
            ? "1px solid rgba(255,255,255,0.1)"
            : "1px solid #E2E8F0",
        },
      }}
    />
  );
}

function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ThemeProvider>
          <AuthProvider>
            <AppRouter />
            <ThemedToaster />
          </AuthProvider>
        </ThemeProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
