import React, { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, query, orderBy, doc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Invoice, InvoiceStatus, Client } from '../types';
import { Receipt, Plus, Search, FileDown, Send, CheckCircle, XCircle, AlertCircle, ExternalLink, Trash2, Edit2, Ban, Eye } from 'lucide-react';
import { cn, formatCurrency, formatDate } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export default function Invoices() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);

  const [formData, setFormData] = useState({
    clientId: '',
    type: 'NFS-e' as 'NF-e' | 'NFS-e' | 'NFC-e',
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
    setLoading(true);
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

  const resetForm = () => {
    setFormData({
      clientId: '',
      type: 'NFS-e',
      totalValue: 0,
      taxes: 0,
      status: InvoiceStatus.DRAFT,
      number: '',
      relatedObjectId: ''
    });
    setEditingInvoice(null);
  };

  const handleEdit = (invoice: Invoice) => {
    setEditingInvoice(invoice);
    setFormData({
      clientId: invoice.clientId,
      type: invoice.type,
      totalValue: invoice.totalValue,
      taxes: invoice.taxes || 0,
      status: invoice.status,
      number: invoice.number,
      relatedObjectId: invoice.relatedObjectId || ''
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Tem certeza que deseja excluir esta nota?')) {
      try {
        await deleteDoc(doc(db, 'invoices', id));
        fetchData();
      } catch (e) {
        console.error(e);
      }
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: InvoiceStatus) => {
    try {
      await updateDoc(doc(db, 'invoices', id), {
        status: newStatus,
        updatedAt: serverTimestamp()
      });
      fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editingInvoice) {
        await updateDoc(doc(db, 'invoices', editingInvoice.id), {
          ...formData,
          updatedAt: serverTimestamp()
        });
      } else {
        await addDoc(collection(db, 'invoices'), {
          ...formData,
          issueDate: serverTimestamp(),
          number: formData.number || `FT-${Math.floor(Math.random() * 10000)}`
        });
      }
      setIsModalOpen(false);
      resetForm();
      fetchData();
    } catch (e) {
      console.error(e);
    }
  }

  const filteredInvoices = invoices.filter(inv => {
    const client = clients.find(c => c.id === inv.clientId);
    const searchString = `${inv.number} ${client?.name || ''}`.toLowerCase();
    return searchString.includes(searchTerm.toLowerCase());
  });

  return (
    <div className="space-y-8 p-4 md:p-0">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h1 className="text-4xl font-black text-white uppercase tracking-tighter">Fluxo Fiscal</h1>
          <p className="text-slate-500 font-medium tracking-tight">Gerenciamento centralizado de documentos fiscais e faturamento.</p>
        </div>
        <button 
          onClick={() => { resetForm(); setIsModalOpen(true); }} 
          className="bg-white hover:bg-blue-50 text-slate-950 px-8 py-5 rounded-3xl flex items-center gap-3 font-black transition-all shadow-[0_20px_50px_rgba(255,255,255,0.1)] active:scale-95 uppercase tracking-widest text-xs"
        >
          <Receipt size={18} /> Emitir Nova Nota
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <div className="bg-blue-600/10 border border-blue-600/20 p-6 rounded-[32px] flex items-start gap-4">
          <div className="bg-blue-600/20 p-3 rounded-2xl">
            <AlertCircle className="text-blue-500 w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-black text-blue-500 uppercase tracking-widest mb-1">Configuração de Emissão</p>
            <p className="text-sm text-blue-400 leading-relaxed max-w-3xl">
              Ambiente em modo de homologação. Transações reais exigem certificado digital (A1) e credenciamento na SEFAZ/Prefeitura.
            </p>
          </div>
        </div>
      </div>

      <div className="relative group max-w-2xl">
        <div className="absolute inset-y-0 left-8 flex items-center pointer-events-none text-slate-600 group-focus-within:text-blue-500 transition-colors">
          <Search size={22} />
        </div>
        <input
          type="text"
          placeholder="Rastrear por número ou cliente..."
          className="w-full bg-slate-900/50 border border-slate-800 rounded-[32px] py-6 pl-20 pr-8 text-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-slate-900 transition-all font-bold placeholder:text-slate-700"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-[48px] overflow-hidden shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-800/20">
                <th className="px-10 py-8 text-[10px] font-black text-slate-600 uppercase tracking-widest">Documento</th>
                <th className="px-10 py-8 text-[10px] font-black text-slate-600 uppercase tracking-widest">Destinatário</th>
                <th className="px-10 py-8 text-[10px] font-black text-slate-600 uppercase tracking-widest text-right">Valor Total</th>
                <th className="px-10 py-8 text-[10px] font-black text-slate-600 uppercase tracking-widest text-center">Status</th>
                <th className="px-10 py-8 text-[10px] font-black text-slate-600 uppercase tracking-widest text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/30">
              {loading ? (
                <tr><td colSpan={5} className="px-10 py-20 text-center text-slate-500 font-bold uppercase tracking-widest animate-pulse">Analizando banco de dados...</td></tr>
              ) : filteredInvoices.length === 0 ? (
                <tr><td colSpan={5} className="px-10 py-24 text-center">
                  <div className="flex flex-col items-center gap-4 text-slate-700">
                    <Receipt size={64} className="opacity-20" />
                    <p className="font-black uppercase tracking-widest text-xs">Sem registros fiscais</p>
                  </div>
                </td></tr>
              ) : (
                filteredInvoices.map(inv => {
                  const client = clients.find(c => c.id === inv.clientId);
                  return (
                    <tr key={inv.id} className="hover:bg-slate-800/10 transition-all group">
                      <td className="px-10 py-8">
                        <div className="flex items-center gap-5">
                          <div className={cn(
                            "w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xs border transition-all",
                            inv.status === InvoiceStatus.ISSUED ? "bg-green-600/10 border-green-500/20 text-green-500" : "bg-slate-800 border-slate-700 text-slate-500"
                          )}>
                            {inv.type.split('-')[0]}
                          </div>
                          <div>
                            <span className="font-mono text-lg font-black text-white tracking-tighter block">{inv.number}</span>
                            <span className="text-[10px] text-slate-600 font-black uppercase tracking-widest mt-1 block italic">{formatDate(inv.issueDate)}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-10 py-8">
                        <p className="font-black text-white uppercase tracking-tighter text-lg truncate max-w-[280px]">{client?.name || '---'}</p>
                        <p className="text-[10px] text-slate-600 font-bold uppercase tracking-widest mt-1">Doc: {client?.document || '---'}</p>
                      </td>
                      <td className="px-10 py-8 text-right">
                        <p className="text-2xl font-black text-white font-mono tracking-tighter">{formatCurrency(inv.totalValue)}</p>
                        <p className="text-[10px] text-slate-600 font-bold uppercase tracking-widest mt-1">Imposto: {formatCurrency(inv.taxes || 0)}</p>
                      </td>
                      <td className="px-10 py-8 text-center">
                        <div className="flex flex-col items-center gap-2">
                          <span className={cn(
                            "px-6 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border",
                            inv.status === InvoiceStatus.ISSUED ? "bg-green-600/20 text-green-500 border-green-500/20 shadow-[0_0_20px_rgba(34,197,94,0.1)]" :
                            inv.status === InvoiceStatus.CANCELLED ? "bg-red-600/20 text-red-500 border-red-500/20 shadow-[0_0_20px_rgba(239,68,68,0.1)]" :
                            inv.status === InvoiceStatus.REJECTED ? "bg-orange-600/20 text-orange-500 border-orange-500/20 shadow-[0_0_20px_rgba(249,115,22,0.1)]" :
                            "bg-slate-800 text-slate-500 border-slate-700"
                          )}>
                            {inv.status}
                          </span>
                        </div>
                      </td>
                      <td className="px-10 py-8 text-right">
                        <div className="flex justify-end gap-3 opacity-0 group-hover:opacity-100 transition-all transform translate-x-4 group-hover:translate-x-0">
                          <button onClick={() => setPreviewInvoice(inv)} className="w-12 h-12 flex items-center justify-center text-blue-400 bg-blue-400/10 hover:bg-blue-600 hover:text-white rounded-2xl transition-all shadow-xl shadow-blue-500/10" title="Visualizar Detalhes">
                            <Eye size={20} />
                          </button>
                          {inv.status === InvoiceStatus.DRAFT && (
                            <>
                              <button onClick={() => handleUpdateStatus(inv.id, InvoiceStatus.ISSUED)} className="w-12 h-12 flex items-center justify-center text-green-500 bg-green-500/10 hover:bg-green-500 hover:text-white rounded-2xl transition-all shadow-xl shadow-green-500/10" title="Autorizar">
                                <CheckCircle size={20} />
                              </button>
                              <button onClick={() => handleEdit(inv)} className="w-12 h-12 flex items-center justify-center text-slate-400 bg-slate-800 hover:bg-slate-700 hover:text-white rounded-2xl transition-all border border-slate-700" title="Editar">
                                <Edit2 size={20} />
                              </button>
                            </>
                          )}
                          {inv.status === InvoiceStatus.ISSUED && (
                            <button onClick={() => handleUpdateStatus(inv.id, InvoiceStatus.CANCELLED)} className="w-12 h-12 flex items-center justify-center text-red-500 bg-red-500/10 hover:bg-red-500 hover:text-white rounded-2xl transition-all shadow-xl shadow-red-500/10" title="Cancelar Nota">
                              <Ban size={20} />
                            </button>
                          )}
                          <button onClick={() => handleDelete(inv.id)} className="w-12 h-12 flex items-center justify-center text-slate-600 hover:bg-red-600 hover:text-white rounded-2xl transition-all border border-slate-800 hover:border-red-500" title="Excluir">
                            <Trash2 size={20} />
                          </button>
                          <button className="w-12 h-12 flex items-center justify-center text-slate-400 bg-slate-800 hover:bg-blue-600 hover:text-white rounded-2xl transition-all border border-slate-700" title="Exportar XML/PDF">
                            <FileDown size={20} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {previewInvoice && (
          <div className="fixed inset-0 z-[110] bg-black/95 backdrop-blur-2xl flex items-center justify-center p-4 overflow-y-auto">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white text-slate-900 w-full max-w-4xl rounded-[48px] overflow-hidden shadow-2xl relative my-auto"
            >
              <div className="bg-slate-900 p-10 flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className="bg-blue-600 p-3 rounded-2xl">
                    <Receipt className="text-white" size={24} />
                  </div>
                  <div>
                    <h3 className="text-white font-black text-xl uppercase tracking-tighter">Documento Fiscal Eletrônico</h3>
                    <p className="text-blue-400 text-[10px] font-black uppercase tracking-widest">{previewInvoice.type} - Nº {previewInvoice.number}</p>
                  </div>
                </div>
                <button onClick={() => setPreviewInvoice(null)} className="text-slate-400 hover:text-white transition-colors p-2">
                  <XCircle size={32} />
                </button>
              </div>

              <div className="p-12 space-y-12">
                <div className="grid grid-cols-2 gap-12">
                  <div className="space-y-6">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-100 pb-2">Destinatário</h4>
                    {(() => {
                      const client = clients.find(c => c.id === previewInvoice.clientId);
                      return (
                        <div className="space-y-2">
                          <p className="text-2xl font-black uppercase tracking-tighter">{client?.name || '---'}</p>
                          <div className="space-y-1">
                            <p className="text-sm font-bold text-slate-500">CNPJ/CPF: <span className="text-slate-900 font-mono">{client?.document || '---'}</span></p>
                            <p className="text-sm font-bold text-slate-500">Email: <span className="text-slate-900">{client?.email || '---'}</span></p>
                            <p className="text-sm font-bold text-slate-500">Telefone: <span className="text-slate-900">{client?.phone || '---'}</span></p>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  <div className="space-y-6">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] border-b border-slate-100 pb-2">Detalhes da Emissão</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Data Emissão</p>
                        <p className="text-sm font-bold">{formatDate(previewInvoice.issueDate)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</p>
                        <span className={cn(
                          "inline-block px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest mt-1",
                          previewInvoice.status === InvoiceStatus.ISSUED ? "bg-green-100 text-green-700" :
                          previewInvoice.status === InvoiceStatus.CANCELLED ? "bg-red-100 text-red-700" :
                          "bg-slate-100 text-slate-600"
                        )}>
                          {previewInvoice.status}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-3xl p-8 border border-slate-100">
                  <div className="flex justify-between items-center mb-6">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Resumo de Valores</h4>
                    <Receipt size={16} className="text-slate-300" />
                  </div>
                  
                  <div className="space-y-4">
                    <div className="flex justify-between items-center text-sm font-bold text-slate-500 uppercase tracking-widest">
                      <span>Base de Cálculo</span>
                      <span className="font-mono text-slate-900">{formatCurrency(previewInvoice.totalValue)}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm font-bold text-red-400 uppercase tracking-widest">
                      <span>Total Impostos</span>
                      <span className="font-mono">{formatCurrency(previewInvoice.taxes || 0)}</span>
                    </div>
                    <div className="pt-4 border-t border-slate-200 mt-4 flex justify-between items-center">
                      <span className="text-lg font-black uppercase tracking-tighter">Valor Líquido</span>
                      <span className="text-4xl font-black font-mono tracking-tighter text-blue-600">
                        {formatCurrency(previewInvoice.totalValue)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-4 pt-6">
                  <button className="flex-1 bg-slate-900 text-white h-16 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-3 hover:bg-slate-800 transition-all active:scale-95 shadow-xl shadow-slate-900/10">
                    <FileDown size={18} /> Baixar PDF
                  </button>
                  <button className="flex-1 bg-blue-600 text-white h-16 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center justify-center gap-3 hover:bg-blue-500 transition-all active:scale-95 shadow-xl shadow-blue-600/10">
                    <Send size={18} /> Enviar p/ Cliente
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {isModalOpen && (
          <div className="fixed inset-0 z-[100] bg-black/98 backdrop-blur-3xl flex items-center justify-center p-4 overflow-y-auto">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 40 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 40 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="bg-slate-900 border border-white/5 w-full max-w-3xl rounded-[60px] p-12 shadow-[0_50px_100px_rgba(0,0,0,0.8)] relative my-auto border-t-white/10"
            >
              <button 
                onClick={() => setIsModalOpen(false)} 
                className="absolute top-12 right-12 text-slate-600 hover:text-white bg-slate-800/10 hover:bg-red-600 transition-all p-3 rounded-2xl group"
              >
                <XCircle size={32} className="group-hover:rotate-90 transition-transform duration-300" />
              </button>
              
              <div className="flex items-center gap-6 mb-12">
                <div className="w-20 h-20 bg-blue-600 rounded-[32px] flex items-center justify-center shadow-2xl shadow-blue-600/30 rotate-3 group-hover:rotate-0 transition-transform">
                  <Receipt size={40} className="text-white" />
                </div>
                <div>
                  <h2 className="text-5xl font-black text-white uppercase tracking-tighter leading-none">
                    {editingInvoice ? 'Ajustar Nota' : 'Nova Emissão'}
                  </h2>
                  <p className="text-xs font-black text-slate-500 uppercase tracking-[0.3em] mt-3">
                    {editingInvoice ? 'Refinamento de registro fiscal' : 'Protocolo de faturamento eletrônico'}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-8">
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-slate-600 uppercase tracking-widest ml-1">Cliente / Razão Social</label>
                  <select 
                    required 
                    className="w-full bg-slate-800/30 border border-slate-700/50 h-24 rounded-[32px] px-10 text-xl text-white appearance-none focus:ring-4 focus:ring-blue-600/20 focus:border-blue-500 outline-none transition-all font-black uppercase tracking-tight"
                    value={formData.clientId} 
                    onChange={e => setFormData({...formData, clientId: e.target.value})}
                  >
                    <option value="">Selecione para faturamento...</option>
                    {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-slate-600 uppercase tracking-widest ml-1">Modelo de Nota</label>
                    <select 
                      className="w-full bg-slate-800/30 border border-slate-700/50 h-24 rounded-[32px] px-10 text-xl text-white appearance-none focus:ring-4 focus:ring-blue-600/20 focus:border-blue-500 outline-none transition-all font-black"
                      value={formData.type} 
                      onChange={e => setFormData({...formData, type: e.target.value as any})}
                    >
                      <option value="NFS-e">NFS-e (Serviços)</option>
                      <option value="NF-e">NF-e (Venda/Remessa)</option>
                      <option value="NFC-e">NFC-e (PDV)</option>
                    </select>
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-slate-600 uppercase tracking-widest ml-1">Valor do Faturamento (R$)</label>
                    <input 
                      type="number" 
                      step="0.01" 
                      required
                      placeholder="0,00"
                      className="w-full bg-slate-800/30 border border-slate-700/50 h-24 rounded-[32px] px-10 text-3xl font-mono font-black text-blue-400 focus:ring-4 focus:ring-blue-600/20 focus:border-blue-500 outline-none transition-all placeholder:text-slate-800"
                      value={formData.totalValue || ''} 
                      onChange={e => setFormData({...formData, totalValue: parseFloat(e.target.value)})} 
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-slate-600 uppercase tracking-widest ml-1">Impostos Acumulados (R$)</label>
                    <input 
                      type="number" 
                      step="0.01" 
                      placeholder="0,00"
                      className="w-full bg-slate-800/30 border border-slate-700/50 h-24 rounded-[32px] px-10 text-2xl font-mono font-black text-red-400 focus:ring-4 focus:ring-blue-600/20 focus:border-blue-500 outline-none transition-all placeholder:text-slate-800"
                      value={formData.taxes || ''} 
                      onChange={e => setFormData({...formData, taxes: parseFloat(e.target.value)})} 
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-slate-600 uppercase tracking-widest ml-1">Identificador / Número</label>
                    <input 
                      type="text" 
                      placeholder="Geração automática..."
                      className="w-full bg-slate-800/30 border border-slate-700/50 h-24 rounded-[32px] px-10 text-xl font-mono font-black text-white uppercase placeholder:text-slate-800 focus:ring-4 focus:ring-blue-600/20 focus:border-blue-500 outline-none transition-all"
                      value={formData.number} 
                      onChange={e => setFormData({...formData, number: e.target.value})} 
                    />
                  </div>
                </div>

                <div className="flex flex-col md:flex-row gap-6 pt-12">
                  <button 
                    type="submit" 
                    className="flex-[2] bg-white hover:bg-blue-50 text-slate-950 h-24 rounded-[32px] font-black uppercase tracking-[0.2em] shadow-[0_20px_50px_rgba(255,255,255,0.1)] hover:scale-[1.02] active:scale-95 transition-all text-sm flex items-center justify-center gap-4"
                  >
                    <Plus size={22} />
                    {editingInvoice ? 'Atualizar Protocolo' : 'Efetivar Emissão'}
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setIsModalOpen(false)} 
                    className="flex-1 bg-slate-800/20 hover:bg-red-600 text-slate-600 hover:text-white h-24 rounded-[32px] font-black uppercase tracking-[0.2em] transition-all text-xs border border-white/5 active:scale-95"
                  >
                    Abortar
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
