import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, signInWithGoogle } from './lib/firebase';
import { seedInitialData } from './lib/seed';
import { 
  LayoutDashboard, 
  Users, 
  Package, 
  Truck, 
  Wrench, 
  Briefcase, 
  FileText, 
  ClipboardList, 
  BarChart3, 
  Warehouse, 
  Receipt,
  Calendar,
  LogOut,
  ChevronRight,
  Menu,
  X,
  Grid
} from 'lucide-react';
import { cn } from './lib/utils';

// Pages (will create them next)
import Dashboard from './pages/Dashboard';
import Clients from './pages/Clients';
import Products from './pages/Products';
import Suppliers from './pages/Suppliers';
import ServicesPage from './pages/Services';
import Kits from './pages/Kits';
import Quotes from './pages/Quotes';
import ServiceOrders from './pages/ServiceOrders';
import Invoices from './pages/Invoices';
import Financial from './pages/Financial';
import Inventory from './pages/Inventory';
import Catalog from './pages/Catalog';
import Agenda from './pages/Agenda';
import Reminders from './components/Reminders';

const SidebarItem = ({ to, icon: Icon, label, active, onClick }: any) => (
  <Link
    to={to}
    onClick={onClick}
    className={cn(
      "flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors rounded-lg group",
      active 
        ? "bg-blue-600 text-white" 
        : "text-slate-400 hover:bg-slate-800 hover:text-white"
    )}
  >
    <Icon className="w-5 h-5" />
    <span>{label}</span>
  </Link>
);

const Layout = ({ user, children }: { user: User, children: React.ReactNode }) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();

  const menuItems = [
    { to: "/", icon: LayoutDashboard, label: "Dashboard" },
    { to: "/catalog", icon: Grid, label: "Catálogo Soluções" },
    { to: "/agenda", icon: Calendar, label: "Agenda" },
    { to: "/clients", icon: Users, label: "Clientes" },
    { to: "/products", icon: Package, label: "Produtos" },
    { to: "/suppliers", icon: Truck, label: "Fornecedores" },
    { to: "/services", icon: Wrench, label: "Serviços" },
    { to: "/kits", icon: Briefcase, label: "Kits Prontos" },
    { to: "/quotes", icon: FileText, label: "Orçamentos" },
    { to: "/orders", icon: ClipboardList, label: "Ordens de Serviço" },
    { to: "/invoices", icon: Receipt, label: "Notas Fiscais" },
    { to: "/inventory", icon: Warehouse, label: "Estoque" },
    { to: "/financial", icon: BarChart3, label: "Financeiro" },
  ];

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden">
      <Reminders />
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden" 
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 border-r border-slate-800 transform transition-transform duration-300 ease-in-out lg:relative lg:translate-x-0",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex flex-col h-full">
          <div className="p-6 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img src="/logo.png" className="w-8 h-8 rounded-lg object-contain" alt="L" onError={(e) => (e.currentTarget.style.display = 'none')} />
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-lg logo-fallback">S</div>
              <span className="font-bold text-xl tracking-tight">SMARTTECH <span className="text-blue-500">IoT</span></span>
            </div>
            <button className="lg:hidden" onClick={() => setIsSidebarOpen(false)}>
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-2 space-y-1">
            {menuItems.map(item => (
              <SidebarItem 
                key={item.to} 
                {...item} 
                active={location.pathname === item.to}
                onClick={() => setIsSidebarOpen(false)}
              />
            ))}
          </div>

          <div className="p-4 border-t border-slate-800">
            <div className="flex items-center gap-3 px-4 py-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-slate-700 overflow-hidden">
                <img src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}`} alt="Avatar" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{user.displayName}</p>
                <p className="text-xs text-slate-500 truncate">{user.email}</p>
              </div>
            </div>
            <button 
              onClick={() => auth.signOut()}
              className="flex items-center gap-3 w-full px-4 py-3 text-sm font-medium text-slate-400 hover:bg-slate-800 hover:text-white rounded-lg transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        <header className="h-16 border-b border-slate-800 bg-slate-900/50 backdrop-blur-sm flex items-center justify-between px-6 lg:px-8">
          <button className="lg:hidden" onClick={() => setIsSidebarOpen(true)}>
            <Menu className="w-6 h-6" />
          </button>
          <div className="text-sm font-medium text-slate-400">
            “Nunca venda apenas produto + instalação. Venda sempre como solução completa.”
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden md:inline text-xs bg-blue-600/20 text-blue-400 px-2 py-1 rounded border border-blue-600/30">
              Admin Mode
            </span>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
};

const Login = () => (
  <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
    <div className="w-full max-w-md bg-slate-900 rounded-2xl border border-slate-800 p-8 shadow-2xl">
      <div className="flex flex-col items-center mb-8 text-center">
        <img src="/logo.png" className="w-32 h-32 mb-6 object-contain" alt="SmartTech Logo" onError={(e) => (e.currentTarget.style.display = 'none')} />
        <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center font-bold text-3xl mb-4 shadow-lg shadow-blue-600/20 logo-fallback">S</div>
        <h1 className="text-3xl font-bold text-white mb-2">SMARTTECH IoT</h1>
        <p className="text-slate-400">Manager System v1.0</p>
      </div>

      <button 
        onClick={signInWithGoogle}
        className="w-full h-12 bg-white text-slate-950 font-semibold rounded-lg flex items-center justify-center gap-3 hover:bg-slate-200 transition-all transform hover:scale-[1.02] active:scale-95"
      >
        <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
        Entrar com Google
      </button>

      <div className="mt-8 pt-8 border-t border-slate-800 text-center">
        <p className="text-xs text-slate-500">© 2026 SMARTTECH IoT - Todos os direitos reservados</p>
      </div>
    </div>
  </div>
);

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
      if (u) {
        seedInitialData();
      }
    });
    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return (
    <Router>
      <Layout user={user}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/catalog" element={<Catalog />} />
          <Route path="/clients" element={<Clients />} />
          <Route path="/products" element={<Products />} />
          <Route path="/suppliers" element={<Suppliers />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/kits" element={<Kits />} />
          <Route path="/quotes" element={<Quotes />} />
          <Route path="/orders" element={<ServiceOrders />} />
          <Route path="/agenda" element={<Agenda />} />
          <Route path="/invoices" element={<Invoices />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/financial" element={<Financial />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Layout>
    </Router>
  );
}
