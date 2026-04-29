import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, where, Timestamp, orderBy, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { 
  Users, 
  Package, 
  FileText, 
  TrendingUp, 
  DollarSign, 
  ShoppingCart,
  Calendar,
  AlertCircle,
  Clock
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatCurrency, cn } from '../lib/utils';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';

import { Product, Kit, Appointment } from '../types';
import { format, isAfter, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

import { OperationType, handleFirestoreError } from '../lib/firebase';

const StatCard = ({ title, value, icon: Icon, color, trend }: any) => (
  <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-sm">
    <div className="flex items-center justify-between mb-4">
      <div className={cn("p-3 rounded-xl", color)}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      {trend && (
        <span className={cn("text-xs font-medium px-2 py-1 rounded-full", trend > 0 ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500")}>
          {trend > 0 ? "+" : ""}{trend}%
        </span>
      )}
    </div>
    <h3 className="text-slate-400 text-sm font-medium mb-1">{title}</h3>
    <p className="text-2xl font-bold text-white tracking-tight">{value}</p>
  </div>
);

export default function Dashboard() {
  const [stats, setStats] = useState({
    clients: 0,
    servicesThisMonth: 0,
    openQuotes: 0,
    totalSales: 0,
    faturamento: 0,
    custo: 0,
    lucro: 0,
  });

  const [topProducts, setTopProducts] = useState<Product[]>([]);
  const [topKits, setTopKits] = useState<Kit[]>([]);
  const [upcomingAppointments, setUpcomingAppointments] = useState<Appointment[]>([]);

  useEffect(() => {
    async function fetchData() {
      try {
        const clientsSnap = await getDocs(collection(db, 'clients'));
        const quotesSnap = await getDocs(collection(db, 'quotes'));
        const osSnap = await getDocs(collection(db, 'serviceOrders'));
        const productsSnap = await getDocs(query(collection(db, 'products'), limit(4)));
        const kitsSnap = await getDocs(query(collection(db, 'kits'), limit(3)));
        const appointmentsSnap = await getDocs(query(
          collection(db, 'appointments'), 
          orderBy('date', 'asc'),
          limit(5)
        ));
        
        setTopProducts(productsSnap.docs.map(d => ({ id: d.id, ...d.data() } as Product)));
        setTopKits(kitsSnap.docs.map(d => ({ id: d.id, ...d.data() } as Kit)));
        setUpcomingAppointments(appointmentsSnap.docs.map(d => ({ id: d.id, ...d.data() } as Appointment)));
        
        let faturamento = 0;
        let custo = 0;
        let openQuotes = 0;
        
        quotesSnap.forEach(doc => {
          const data = doc.data();
          if (data.status === 'draft' || data.status === 'sent') openQuotes++;
          if (data.status === 'approved') {
            faturamento += data.totalValue || 0;
            custo += data.totalCost || 0;
          }
        });

        osSnap.forEach(doc => {
          const data = doc.data();
          if (data.status === 'completed') {
            faturamento += data.value || 0;
            custo += data.cost || 0;
          }
        });

        setStats({
          clients: clientsSnap.size,
          servicesThisMonth: osSnap.size, // Simplified
          openQuotes,
          totalSales: quotesSnap.size,
          faturamento,
          custo,
          lucro: faturamento - custo,
        });
      } catch (e) {
        handleFirestoreError(e, OperationType.LIST, 'dashboard_fetch');
      }
    }
    fetchData();
  }, []);

  const data = [
    { name: 'Jan', faturamento: 4000, custo: 2400 },
    { name: 'Fev', faturamento: 3000, custo: 1398 },
    { name: 'Mar', faturamento: 2000, custo: 9800 },
    { name: 'Abr', faturamento: 2780, custo: 3908 },
    { name: 'Mai', faturamento: 1890, custo: 4800 },
    { name: 'Jun', faturamento: stats.faturamento || 2390, custo: stats.custo || 3800 },
  ];

  return (
    <div className="space-y-8 pb-12">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Dashboard</h1>
        <p className="text-slate-400">Bem-vindo ao SMARTTECH IoT Manager.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total de Clientes" 
          value={stats.clients} 
          icon={Users} 
          color="bg-blue-600"
          trend={12}
        />
        <StatCard 
          title="Orçamentos em Aberto" 
          value={stats.openQuotes} 
          icon={FileText} 
          color="bg-amber-600"
        />
        <StatCard 
          title="Faturamento Total" 
          value={formatCurrency(stats.faturamento)} 
          icon={DollarSign} 
          color="bg-emerald-600"
          trend={8}
        />
        <StatCard 
          title="Lucro Líquido" 
          value={formatCurrency(stats.lucro)} 
          icon={TrendingUp} 
          color="bg-indigo-600"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
         <div className="lg:col-span-3 space-y-8">
            <div className="bg-slate-900 border border-slate-800 p-8 rounded-[32px] shadow-2xl">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-xl font-black text-white uppercase tracking-tighter">Desempenho Financeiro</h2>
                  <p className="text-xs text-slate-500 font-medium">Faturamento vs Custos Operacionais</p>
                </div>
                <div className="flex gap-6">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Faturamento</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-red-600 rounded-full"></div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Custos</span>
                  </div>
                </div>
              </div>
              <div className="h-[350px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data}>
                    <defs>
                      <linearGradient id="colorFaturamento" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(v) => `R$${v}`} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '16px', fontSize: '12px' }}
                      itemStyle={{ color: '#fff' }}
                    />
                    <Area type="monotone" dataKey="faturamento" stroke="#2563eb" fillOpacity={1} fill="url(#colorFaturamento)" strokeWidth={4} />
                    <Area type="monotone" dataKey="custo" stroke="#ef4444" fill="none" strokeWidth={2} strokeDasharray="5 5" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Produtos em Destaque Visuais */}
            <div>
               <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-black text-white uppercase tracking-tighter">Produtos em Destaque</h2>
                  <button className="text-[10px] font-black text-blue-500 uppercase tracking-widest hover:underline">Ver Estoque Completo</button>
               </div>
               <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  {topProducts.map(product => (
                    <div key={product.id} className="bg-slate-900 border border-slate-800 p-4 rounded-3xl group hover:border-blue-500/50 transition-all shadow-lg">
                       <div className="aspect-square bg-slate-800 rounded-2xl mb-4 overflow-hidden relative">
                          {product.imageUrl ? (
                            <img src={product.imageUrl} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt={product.name} />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-700">
                               <Package size={32} />
                            </div>
                          )}
                          <div className="absolute top-2 right-2">
                             <div className="bg-slate-900/80 backdrop-blur px-2 py-1 rounded-lg text-[8px] font-black text-white uppercase tracking-tighter">R$ {product.salePrice}</div>
                          </div>
                       </div>
                       <h4 className="text-xs font-bold text-white truncate mb-1">{product.name}</h4>
                       <p className="text-[9px] text-slate-500 uppercase tracking-widest font-black leading-none">{product.category}</p>
                    </div>
                  ))}
               </div>
            </div>
         </div>

         <div className="space-y-8">
            <div className="bg-slate-900 border border-slate-800 p-8 rounded-[32px] shadow-xl">
              <h2 className="text-lg font-black text-white mb-6 uppercase tracking-tighter flex items-center gap-2">
                <Calendar size={20} className="text-blue-500" /> Próximos Eventos
              </h2>
              <div className="space-y-6">
                {upcomingAppointments.length === 0 ? (
                  <p className="text-slate-500 text-xs italic">Nenhum evento agendado.</p>
                ) : (
                  upcomingAppointments.map((app, idx) => {
                    const appDate = parseISO(app.date);
                    return (
                      <div key={app.id} className="flex gap-4 group">
                        <div className={cn(
                          "w-12 h-14 rounded-2xl flex flex-col items-center justify-center font-black shrink-0 transition-all",
                          idx === 0 ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-500"
                        )}>
                          <span className="text-[9px] uppercase tracking-tighter">
                            {format(appDate, 'MMM', { locale: ptBR })}
                          </span>
                          <span className="text-xl leading-none">
                            {format(appDate, 'dd')}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-bold text-white truncate uppercase tracking-tight">{app.title}</h4>
                          <p className="text-[10px] text-slate-500 uppercase font-black tracking-widest mt-0.5">Visita Técnica</p>
                          <div className="flex items-center gap-1.5 mt-2 text-[9px] text-slate-400 font-bold uppercase">
                            <Clock className={cn("w-3 h-3", idx === 0 ? "text-blue-500" : "text-slate-600")} />
                            <span>{app.startTime} - {app.endTime}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              <Link 
                to="/agenda" 
                className="block w-full mt-10 py-4 bg-slate-800/50 hover:bg-slate-800 rounded-2xl text-[10px] font-black text-slate-400 uppercase tracking-widest transition-all text-center"
              >
                Ver agenda completa
              </Link>
            </div>

            {/* Kits em Alta */}
            <div className="bg-blue-600 rounded-[32px] p-8 shadow-2xl shadow-blue-600/30 overflow-hidden relative">
               <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>
               <h2 className="text-lg font-black text-white mb-6 uppercase tracking-tighter relative z-10">Kits em Alta</h2>
               <div className="space-y-4 relative z-10">
                  {topKits.map(kit => (
                    <div key={kit.id} className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10 flex items-center gap-4 hover:bg-white/20 transition-all cursor-pointer">
                       <div className="w-12 h-12 rounded-xl bg-slate-900/50 shrink-0 overflow-hidden">
                          {kit.imageUrl ? (
                            <img src={kit.imageUrl} className="w-full h-full object-cover" alt="" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-white/20">
                               <Package size={20} />
                            </div>
                          )}
                       </div>
                       <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-black text-white uppercase truncate">{kit.name}</h4>
                          <p className="text-[10px] text-blue-100 font-medium">A partir de {formatCurrency(kit.salePrice)}</p>
                       </div>
                       <TrendingUp className="text-blue-200" size={16} />
                    </div>
                  ))}
               </div>
            </div>
         </div>
      </div>
    </div>
  );
}
