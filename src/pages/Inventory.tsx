import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, orderBy, updateDoc, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Product } from '../types';
import { Warehouse, ArrowUp, ArrowDown, Search, AlertCircle, ShoppingCart } from 'lucide-react';
import { formatCurrency, cn } from '../lib/utils';

export default function Inventory() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchInventory();
  }, []);

  async function fetchInventory() {
    try {
      const q = query(collection(db, 'products'), orderBy('stock', 'asc'));
      const snap = await getDocs(q);
      setProducts(snap.docs.map(d => ({ id: d.id, ...d.data() } as Product)));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  const filtered = products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
  const lowStock = products.filter(p => p.stock <= 5);
  const totalValue = products.reduce((acc, p) => acc + (p.costPrice * p.stock), 0);

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tighter">Estoque</h1>
          <p className="text-slate-400">Controle de entrada e saída de equipamentos.</p>
        </div>
        <div className="text-right">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-1">Valor Total em Ativos</span>
            <span className="text-2xl font-black text-white">{formatCurrency(totalValue)}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-600/20 text-amber-500 rounded-xl flex items-center justify-center"><AlertCircle/></div>
            <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase">Abaixo do Mínimo</span>
                <div className="text-xl font-bold text-white">{lowStock.length} Produtos</div>
            </div>
        </div>
        {/* More stats could go here */}
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5" />
          <input type="text" placeholder="Buscar no estoque..." className="w-full bg-slate-800 border border-slate-700 rounded-xl py-3 pl-10 pr-4 text-white" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
        </div>

        <div className="overflow-x-auto">
            <table className="w-full text-left">
                <thead>
                    <tr className="text-xs font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">
                        <th className="px-4 py-4">Equipamento</th>
                        <th className="px-4 py-4">Categoria</th>
                        <th className="px-4 py-4 text-center">Saldo Atual</th>
                        <th className="px-4 py-4 text-right">Custo Médio</th>
                        <th className="px-4 py-4 text-right">Total em Estoque</th>
                        <th className="px-4 py-4">Status</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                    {filtered.map(p => (
                        <tr key={p.id} className="hover:bg-slate-800/30">
                            <td className="px-4 py-4 font-bold text-white">{p.name}</td>
                            <td className="px-4 py-4"><span className="text-xs bg-slate-800 px-2 py-1 rounded text-slate-400 capitalize">{p.category}</span></td>
                            <td className="px-4 py-4 text-center">
                                <div className="flex items-center justify-center gap-3">
                                    <button className="bg-slate-800 p-1 rounded hover:text-white" onClick={async () => { await updateDoc(doc(db,'products',p.id), {stock: p.stock -1}); fetchInventory(); }}><ArrowDown size={14}/></button>
                                    <span className={cn("font-black", p.stock <= 5 ? "text-red-500" : "text-white")}>{p.stock}</span>
                                    <button className="bg-slate-800 p-1 rounded hover:text-white" onClick={async () => { await updateDoc(doc(db,'products',p.id), {stock: p.stock +1}); fetchInventory(); }}><ArrowUp size={14}/></button>
                                </div>
                            </td>
                            <td className="px-4 py-4 text-right text-slate-400">{formatCurrency(p.costPrice)}</td>
                            <td className="px-4 py-4 text-right font-bold text-white">{formatCurrency(p.costPrice * p.stock)}</td>
                            <td className="px-4 py-4">
                                {p.stock <= 5 ? (
                                    <span className="flex items-center gap-1 text-[10px] font-bold text-red-500 uppercase"><AlertCircle size={12}/> Comprar Urgente</span>
                                ) : (
                                    <span className="text-[10px] font-bold text-green-500 uppercase">Estoque OK</span>
                                )}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
      </div>
    </div>
  );
}
