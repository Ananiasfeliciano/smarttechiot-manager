import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { formatCurrency, formatDate } from '../lib/utils';
import { BarChart3, TrendingUp, TrendingDown, DollarSign, ArrowUpRight, ArrowDownRight, Wallet } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell, CartesianGrid } from 'recharts';

export default function Financial() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [totals, setTotals] = useState({ revenue: 0, costs: 0, profit: 0 });

  useEffect(() => {
    async function fetchFinancials() {
      try {
        const [qSnap, oSnap] = await Promise.all([
          getDocs(collection(db, 'quotes')),
          getDocs(collection(db, 'serviceOrders'))
        ]);

        let revenue = 0;
        let costs = 0;

        qSnap.forEach(doc => {
          const d = doc.data();
          if (d.status === 'approved') {
            revenue += d.totalValue || 0;
            costs += d.totalCost || 0;
          }
        });

        oSnap.forEach(doc => {
          const d = doc.data();
          if (d.status === 'completed') {
            revenue += d.value || 0;
            costs += d.cost || 0;
          }
        });

        setTotals({ revenue, costs, profit: revenue - costs });
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    fetchFinancials();
  }, []);

  const chartData = [
    { name: 'Entradas', value: totals.revenue, color: '#22c55e' },
    { name: 'Saídas (Custos)', value: totals.costs, color: '#ef4444' },
    { name: 'Lucro Líquido', value: totals.profit, color: '#3b82f6' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white tracking-tighter">Financeiro</h1>
        <p className="text-slate-400">Visão geral de saúde financeira da SMARTTECH IoT.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10"><DollarSign size={80}/></div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-2">Faturamento de Projetos</span>
            <div className="text-3xl font-black text-white">{formatCurrency(totals.revenue)}</div>
            <div className="mt-4 flex items-center gap-1 text-green-500 text-xs font-bold">
                <ArrowUpRight size={16}/> +14% em relação ao mês anterior
            </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10"><TrendingDown size={80}/></div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-2">Custos de Equipamentos/Mão de Obra</span>
            <div className="text-3xl font-black text-red-500">{formatCurrency(totals.costs)}</div>
            <div className="mt-4 flex items-center gap-1 text-red-400 text-xs font-bold opacity-60">
                <ArrowDownRight size={16}/> Custos controlados
            </div>
        </div>
        <div className="bg-blue-600 border border-blue-500 p-8 rounded-3xl relative overflow-hidden shadow-2xl shadow-blue-600/20">
            <div className="absolute top-0 right-0 p-4 opacity-20"><TrendingUp size={80}/></div>
            <span className="text-xs font-bold text-blue-200 uppercase tracking-widest block mb-2">Lucro Real Estimado</span>
            <div className="text-3xl font-black text-white">{formatCurrency(totals.profit)}</div>
            <div className="mt-4 flex items-center gap-1 text-blue-100 text-xs font-bold">
                Margem Líquida: {totals.revenue > 0 ? ((totals.profit / totals.revenue) * 100).toFixed(1) : 0}%
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-3xl p-8">
            <h3 className="text-xl font-bold text-white mb-8 uppercase tracking-widest">Distribuição Monetária</h3>
            <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                        <XAxis dataKey="name" stroke="#64748b" axisLine={false} tickLine={false} />
                        <YAxis stroke="#64748b" axisLine={false} tickLine={false} tickFormatter={(v) => `R$${v}`} />
                        <Tooltip 
                            cursor={{fill: '#1e293b', opacity: 0.4}}
                            contentStyle={{backgroundColor: '#0f172a', borderRadius: '12px', border: '1px solid #1e293b'}}
                        />
                        <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                            {chartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                        </Bar>
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8">
            <h3 className="text-xl font-bold text-white mb-6 uppercase tracking-widest">Dica Estratégica</h3>
            <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800/50 space-y-4">
                <div className="w-12 h-12 bg-blue-600/20 text-blue-500 rounded-xl flex items-center justify-center">
                    <Wallet size={24}/>
                </div>
                <p className="text-slate-300 text-sm italic font-medium leading-relaxed">
                    "O lucro da SMARTTECH IoT vem do valor agregado na solução. 
                    Mantenha o foco em KITS fechados para otimizar a margem."
                </p>
                <div className="pt-4 border-t border-slate-800">
                    <button className="text-xs font-bold text-blue-500 uppercase tracking-widest hover:text-blue-400">Revisar Kits Prontos</button>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
}
