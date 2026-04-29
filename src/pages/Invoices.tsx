import React, { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, query, orderBy, where, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Invoice, InvoiceStatus, Client } from '../types';
import { Receipt, Plus, Search, FileDown, Send, CheckCircle, XCircle, AlertCircle, ExternalLink } from 'lucide-react';
import { cn, formatCurrency, formatDate } from '../lib/utils';

export default function Invoices() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const [formData, setFormData] = useState({
    clientId: '',
    type: 'NFS-e' as any,
    totalValue: 0,
    taxes: 0,
    status: InvoiceStatus.DRAFT,
    number: '',
    relatedObjectId: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const q = query(collection(db, 'invoices'), orderBy('issueDate', 'desc'));
      const [iSnap, cSnap] = await Promise.all([
        getDocs(q),
        getDocs(collection(db, 'clients'))
      ]);
      setInvoices(iSnap.docs.map(d => ({ id: d.id, ...d.data() } as Invoice)));
      setClients(cSnap.docs.map(d => ({ id: d.id, ...d.data() } as Client)));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await addDoc(collection(db, 'invoices'), {
      ...formData,
      issueDate: serverTimestamp(),
      number: formData.number || `FT-${Math.floor(Math.random()*10000)}`
    });
    setIsModalOpen(false);
    fetchData();
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Módulo Fiscal</h1>
          <p className="text-slate-400 font-medium">Controle de notas fiscais de serviço e produtos.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-slate-100 hover:bg-white text-slate-950 px-6 py-2 rounded-xl flex items-center gap-2 font-bold transition-all shadow-xl shadow-white/10">
          <Receipt size={20} /> Emitir Nota
        </button>
      </div>

      <div className="bg-blue-600/10 border border-blue-600/20 p-4 rounded-xl flex items-center gap-4 mb-8">
        <AlertCircle className="text-blue-500 w-6 h-6 flex-shrink-0" />
        <p className="text-sm text-blue-400 font-medium">
          “Para emitir nota fiscal oficialmente, é necessário configurar CNPJ, certificado digital, regime tributário e integração fiscal autorizada.”
        </p>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
        <table className="w-full text-left border-collapse">
            <thead className="bg-slate-800/50">
                <tr>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Número / Tipo</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Cliente</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Valor</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Status</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-widest">Data</th>
                    <th className="px-6 py-4"></th>
                </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
                {invoices.length === 0 && (
                    <tr><td colSpan={6} className="px-6 py-12 text-center text-slate-500">Nenhuma nota emitida.</td></tr>
                )}
                {invoices.map(inv => {
                    const client = clients.find(c => c.id === inv.clientId);
                    return (
                        <tr key={inv.id} className="hover:bg-slate-800/30 transition-colors group">
                            <td className="px-6 py-4 font-mono text-sm text-white">{inv.number} <span className="text-[10px] bg-slate-800 px-1.5 py-0.5 rounded ml-2">{inv.type}</span></td>
                            <td className="px-6 py-4 font-bold text-white">{client?.name || '---'}</td>
                            <td className="px-6 py-4 font-bold text-blue-400">{formatCurrency(inv.totalValue)}</td>
                            <td className="px-6 py-4">
                                <span className={cn(
                                    "px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase",
                                    inv.status === InvoiceStatus.ISSUED ? "bg-green-600/20 text-green-500" : "bg-slate-800 text-slate-500"
                                )}>
                                    {inv.status}
                                </span>
                            </td>
                            <td className="px-6 py-4 text-xs text-slate-500">{formatDate(inv.issueDate)}</td>
                            <td className="px-6 py-4 text-right">
                                <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button className="p-2 text-slate-400 hover:text-white rounded-lg"><FileDown size={18}/></button>
                                    <button className="p-2 text-slate-400 hover:text-blue-500 rounded-lg"><Send size={18}/></button>
                                    <button className="p-2 text-slate-400 hover:text-white rounded-lg"><ExternalLink size={18}/></button>
                                </div>
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
      </div>

      {isModalOpen && (
          <div className="fixed inset-0 z-[80] bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
              <div className="bg-slate-900 border border-slate-800 w-full max-w-xl rounded-3xl p-8 shadow-2xl relative">
                  <button onClick={() => setIsModalOpen(false)} className="absolute top-6 right-6 text-slate-500 hover:text-white"><XCircle size={32}/></button>
                  <h2 className="text-3xl font-black text-white mb-2 uppercase tracking-tighter">Emissão de Nota</h2>
                  <p className="text-slate-500 mb-8 font-medium">Preencha os dados (Ambiente de Homologação).</p>

                  <form onSubmit={handleSubmit} className="space-y-6">
                      <div className="space-y-2">
                          <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Cliente Destinatário</label>
                          <select required className="w-full bg-slate-800 h-14 rounded-2xl px-6 text-white appearance-none ring-1 ring-slate-700" value={formData.clientId} onChange={e => setFormData({...formData, clientId: e.target.value})}>
                              <option value="">Selecione um cliente...</option>
                              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                          </select>
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Tipo de Nota</label>
                            <select className="w-full bg-slate-800 h-14 rounded-2xl px-6 text-white appearance-none ring-1 ring-slate-700" value={formData.type} onChange={e => setFormData({...formData, type: e.target.value as any})}>
                                <option value="NFS-e">NFS-e (Serviço)</option>
                                <option value="NF-e">NF-e (Produto)</option>
                                <option value="NFC-e">NFC-e (Consumidor)</option>
                            </select>
                        </div>
                        <div className="space-y-2">
                             <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Valor Total (R$)</label>
                             <input type="number" step="0.01" className="w-full bg-slate-800 h-14 rounded-2xl px-6 text-white ring-1 ring-slate-700" value={formData.totalValue} onChange={e => setFormData({...formData, totalValue: parseFloat(e.target.value)})} />
                        </div>
                      </div>

                      <div className="py-6 border-t border-slate-800 flex justify-end gap-4">
                          <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-3 text-slate-500 font-bold uppercase tracking-widest">Descartar</button>
                          <button type="submit" className="bg-white text-slate-950 px-10 py-3 rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-white/20 hover:scale-105 active:scale-95 transition-all">
                              Autorizar Nota
                          </button>
                      </div>
                  </form>
              </div>
          </div>
      )}
    </div>
  );
}
