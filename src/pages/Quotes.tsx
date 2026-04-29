import React, { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, query, orderBy, where, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Quote, QuoteStatus, Client, Product, Service, Kit } from '../types';
import { FileText, Plus, Search, Eye, CheckCircle, XCircle, Send, Calculator, X, Trash2, ChevronDown, Package } from 'lucide-react';
import { cn, formatCurrency, formatDate } from '../lib/utils';

export default function Quotes() {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [kits, setKits] = useState<Kit[]>([]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const [editingQuote, setEditingQuote] = useState<Quote | null>(null);
  const [formData, setFormData] = useState({
    clientId: '',
    items: [] as any[],
    discount: 0,
    status: QuoteStatus.DRAFT,
    notes: '',
    validUntil: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const qQuotes = query(collection(db, 'quotes'), orderBy('createdAt', 'desc'));
      const [qSnap, cSnap, pSnap, sSnap, kSnap] = await Promise.all([
        getDocs(qQuotes),
        getDocs(collection(db, 'clients')),
        getDocs(collection(db, 'products')),
        getDocs(collection(db, 'services')),
        getDocs(collection(db, 'kits'))
      ]);

      setQuotes(qSnap.docs.map(d => ({ id: d.id, ...d.data() } as Quote)));
      setClients(cSnap.docs.map(d => ({ id: d.id, ...d.data() } as Client)));
      setProducts(pSnap.docs.map(d => ({ id: d.id, ...d.data() } as Product)));
      setServices(sSnap.docs.map(d => ({ id: d.id, ...d.data() } as Service)));
      setKits(kSnap.docs.map(d => ({ id: d.id, ...d.data() } as Kit)));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  const totals = formData.items.reduce((acc, item) => {
    acc.total += item.price * item.quantity;
    acc.cost += (item.cost || 0) * item.quantity;
    return acc;
  }, { total: 0, cost: 0 });

  const finalTotal = totals.total - formData.discount;
  const finalProfit = finalTotal - totals.cost;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editingQuote) {
        await updateDoc(doc(db, 'quotes', editingQuote.id), {
          ...formData,
          totalValue: finalTotal,
          totalCost: totals.cost,
          updatedAt: serverTimestamp()
        });
      } else {
        await addDoc(collection(db, 'quotes'), {
          ...formData,
          totalValue: finalTotal,
          totalCost: totals.cost,
          createdAt: serverTimestamp()
        });
      }
      setIsModalOpen(false);
      setEditingQuote(null);
      resetForm();
      fetchData();
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar orçamento.');
    }
  }

  function resetForm() {
    setEditingQuote(null);
    setFormData({
      clientId: '',
      items: [],
      discount: 0,
      status: QuoteStatus.DRAFT,
      notes: '',
      validUntil: ''
    });
  }

  const addItem = (type: 'product' | 'service' | 'kit', id: string) => {
    let item;
    if (type === 'product') item = products.find(p => p.id === id);
    if (type === 'service') item = services.find(s => s.id === id);
    if (type === 'kit') item = kits.find(k => k.id === id);

    if (item) {
      setFormData(prev => ({
        ...prev,
        items: [...prev.items, {
          id: item.id,
          name: item.name,
          type,
          price: (item as any).salePrice || (item as any).minPrice,
          cost: (item as any).costPrice || 0,
          imageUrl: (item as any).imageUrl || '',
          quantity: 1
        }]
      }));
    }
  };

  const handleEdit = (quote: Quote) => {
    setEditingQuote(quote);
    setFormData({
      clientId: quote.clientId,
      items: quote.items || [],
      discount: quote.discount || 0,
      status: quote.status || QuoteStatus.DRAFT,
      notes: quote.notes || '',
      validUntil: quote.validUntil || ''
    });
    setIsModalOpen(true);
  };

  const removeItem = (index: number) => {
    setFormData(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }));
  };

  async function handleApprove(quote: Quote) {
    if (!confirm('Deseja aprovar este orçamento e gerar a Ordem de Serviço automaticamente?')) return;
    
    try {
      // 1. Update Quote Status
      await updateDoc(doc(db, 'quotes', quote.id), { status: QuoteStatus.APPROVED });
      
      // 2. Create Service Order based on Quote
      const client = clients.find(c => c.id === quote.clientId);
      await addDoc(collection(db, 'serviceOrders'), {
        clientId: quote.clientId,
        date: serverTimestamp(),
        technician: 'A definir',
        type: 'Instalação/Serviço (Ref: ' + quote.id.slice(-6).toUpperCase() + ')',
        itemsUsed: quote.items,
        problemDescription: 'Serviço originado do orçamento aprovável #' + quote.id.slice(-6).toUpperCase() + '.',
        solutionApplied: 'Aguardando execução técnica.',
        value: quote.totalValue,
        cost: quote.totalCost,
        paymentMethod: 'A combinar',
        status: 'scheduled',
        createdAt: serverTimestamp()
      });

      alert('Orçamento aprovado! Ordem de serviço gerada com sucesso.');
      fetchData();
    } catch (e) {
      console.error(e);
      alert('Erro ao processar aprovação.');
    }
  }

  const [previewQuote, setPreviewQuote] = useState<Quote | null>(null);

  const shareOnWhatsApp = (quote: Quote) => {
    const client = clients.find(c => c.id === quote.clientId);
    const itemsText = quote.items?.map(i => `- ${i.quantity}x ${i.name}: ${formatCurrency(i.price * i.quantity)}`).join('%0A') || 'Nenhum item';
    const message = `Olá ${client?.name || ''}! Segue proposta da SMARTTECH IoT:%0A%0A*Proposta #${quote.id.slice(-6).toUpperCase()}*%0A%0A*Itens:*%0A${itemsText}%0A%0A*Valor Total:* ${formatCurrency(quote.totalValue)}%0A%0A_Sistema completo instalado, configurado e testado pela SMARTTECH IoT._%0A%0APodemos seguir com a agenda?`;
    window.open(`https://wa.me/${client?.phone.replace(/\D/g, '')}?text=${message}`, '_blank');
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Orçamentos</h1>
          <p className="text-slate-400">Gere propostas comerciais profissionais para seus clientes.</p>
        </div>
        <button 
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-xl flex items-center gap-2 font-bold transition-all shadow-lg shadow-blue-600/20"
        >
          <Plus className="w-5 h-5" /> Novo Orçamento
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {quotes.map(quote => {
          const client = clients.find(c => c.id === quote.clientId);
          return (
            <div key={quote.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row md:items-center gap-6 hover:border-slate-700 transition-all">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <span className={cn(
                    "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
                    quote.status === QuoteStatus.APPROVED ? "bg-green-600/20 text-green-500" :
                    quote.status === QuoteStatus.REJECTED ? "bg-red-600/20 text-red-500" :
                    "bg-slate-600/20 text-slate-400"
                  )}>
                    {quote.status}
                  </span>
                  <span className="text-xs text-slate-500 font-mono">#{quote.id.slice(-6).toUpperCase()}</span>
                </div>
                <h3 className="text-xl font-bold text-white">{client?.name || 'Cliente Desconhecido'}</h3>
                <p className="text-sm text-slate-400">{(quote.items?.length || 0)} itens inclusos • Criado em {formatDate(quote.createdAt)}</p>
              </div>

              <div className="flex flex-col items-end gap-1">
                <span className="text-2xl font-bold text-white">{formatCurrency(quote.totalValue)}</span>
                <span className="text-xs text-green-500 font-medium opacity-50">Lucro Interno {formatCurrency(quote.totalValue - quote.totalCost)}</span>
              </div>

              <div className="flex gap-2 pl-4 border-l border-slate-800">
                <button 
                  onClick={() => handleEdit(quote)}
                  className="p-2 text-slate-400 hover:text-blue-500 rounded-lg hover:bg-slate-800" title="Editar Orçamento"
                >
                  <Calculator size={20} />
                </button>
                <button 
                  onClick={() => setPreviewQuote(quote)}
                  className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800" title="Ver Proposta"
                >
                  <Eye size={20} />
                </button>
                <button 
                  onClick={() => {
                    if (quote.items) {
                      shareOnWhatsApp(quote);
                    } else {
                      alert('Este orçamento não possui itens.');
                    }
                  }}
                  className="p-2 text-slate-400 hover:text-green-500 rounded-lg hover:bg-slate-800" title="Enviar WhatsApp"
                >
                  <Send size={20} />
                </button>
                {quote.status === QuoteStatus.DRAFT && (
                  <button 
                    onClick={() => handleApprove(quote)}
                    className="p-2 text-slate-400 hover:text-green-500 rounded-lg hover:bg-slate-800" title="Aprovar e Gerar OS"
                  >
                    <CheckCircle size={20} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal de Preview Comercial (Proposta Profissional) */}
      {previewQuote && (
        <div className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 w-full max-w-3xl rounded-3xl overflow-hidden flex flex-col shadow-2xl">
            <div className="p-8 md:p-12 space-y-8 overflow-y-auto max-h-[85vh]">
              {/* Header da Proposta */}
              <div className="flex flex-col md:flex-row justify-between items-start gap-6 border-b border-slate-100 pb-8">
                <div className="flex flex-row items-start gap-6">
                  {/* Empresa Logo (SmartTech) */}
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-3">
                      <img src="/logo.png" className="h-12 object-contain" alt="SmartTech IoT" onError={(e) => (e.currentTarget.style.display = 'none')} />
                      <div className="flex items-center gap-2 logo-fallback">
                        <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center font-bold text-xl text-white">S</div>
                        <span className="font-bold text-2xl tracking-tight text-slate-900">SMARTTECH <span className="text-blue-600">IoT</span></span>
                      </div>
                    </div>
                    <h2 className="text-4xl font-black text-slate-900 uppercase tracking-tighter">PROPOSTA COMERCIAL</h2>
                    <p className="text-slate-500 font-medium">#{previewQuote.id.slice(-6).toUpperCase()} • {formatDate(previewQuote.createdAt)}</p>
                  </div>

                  {/* Client Logo if exists */}
                  {clients.find(c => c.id === previewQuote.clientId)?.logoUrl && (
                    <div className="pl-6 border-l border-slate-100 flex flex-col justify-center h-full min-h-[60px]">
                       <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mb-1">Para o Cliente</p>
                       <img src={clients.find(c => c.id === previewQuote.clientId)?.logoUrl} className="h-14 object-contain" alt="Logo Cliente" />
                    </div>
                  )}
                </div>

                <div className="text-right">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Para o Cliente</p>
                  <p className="text-xl font-bold text-slate-900">{clients.find(c => c.id === previewQuote.clientId)?.name}</p>
                  <p className="text-sm text-slate-500">{clients.find(c => c.id === previewQuote.clientId)?.phone}</p>
                </div>
              </div>

              {/* Tabela de Itens (Sem custos) */}
              <div className="space-y-4">
                <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest">Soluções e Equipamentos</h3>
                <div className="border border-slate-100 rounded-2xl overflow-hidden">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase">Solução</th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase text-center">Quantidade</th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase text-right">Valor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {previewQuote.items?.map((item, i) => (
                        <tr key={i}>
                          <td className="px-6 py-4">
                             <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-lg bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                                   {item.imageUrl ? (
                                     <img src={item.imageUrl} className="w-full h-full object-cover" alt="" />
                                   ) : (
                                     <div className="w-full h-full flex items-center justify-center text-slate-300">
                                        <Package size={20} />
                                     </div>
                                   )}
                                </div>
                                <div>
                                   <p className="font-bold text-slate-900">{item.name}</p>
                                   <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest">{item.type}</p>
                                </div>
                             </div>
                          </td>
                          <td className="px-6 py-4 text-center font-medium text-slate-600">{item.quantity} un</td>
                          <td className="px-6 py-4 text-right font-bold text-slate-900">{formatCurrency(item.price * item.quantity)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Rodapé e Fechamento */}
              <div className="flex flex-col md:flex-row justify-between items-end gap-8 pt-8">
                <div className="flex-1 space-y-4">
                  <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100">
                    <p className="text-blue-700 font-bold text-sm mb-1 italic">Diferencial SMARTTECH:</p>
                    <p className="text-blue-900 font-black text-lg leading-tight uppercase tracking-tight">“Sistema completo instalado, configurado e testado pela SMARTTECH IoT.”</p>
                  </div>
                  <p className="text-xs text-slate-400 italic">Observações: {previewQuote.notes || 'Sem observações adicionais.'}</p>
                </div>
                <div className="text-right space-y-1">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Investimento Total</p>
                  <p className="text-5xl font-black text-blue-600 tracking-tighter">{formatCurrency(previewQuote.totalValue)}</p>
                </div>
              </div>
            </div>

            <div className="p-8 bg-slate-50 border-t border-slate-100 flex flex-col md:flex-row gap-4">
              <button 
                onClick={() => shareOnWhatsApp(previewQuote)}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-3 transition-all shadow-xl shadow-green-600/20"
              >
                <Send size={20}/> Compartilhar no WhatsApp
              </button>
              <button 
                onClick={() => setPreviewQuote(null)}
                className="px-8 py-4 text-slate-500 font-bold hover:text-slate-900"
              >
                Fechar Visualização
              </button>
            </div>
          </div>
        </div>
      )}


      {isModalOpen && (
        <div className="fixed inset-0 z-[70] bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-800 flex justify-between bg-slate-800/20">
              <h2 className="text-2xl font-bold text-white uppercase tracking-tighter">
                {editingQuote ? 'Editar Orçamento' : 'Gerar Orçamento Pro'}
              </h2>
              <button onClick={() => { setIsModalOpen(false); setEditingQuote(null); }} className="text-slate-400 hover:text-white"><X size={28}/></button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-8">
                {/* Client Selection */}
                <div className="space-y-3">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Selecione o Cliente</label>
                  <select 
                    required 
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-4 text-white appearance-none"
                    value={formData.clientId}
                    onChange={e => setFormData({...formData, clientId: e.target.value})}
                  >
                    <option value="">Escolha um cliente...</option>
                    {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>

                {/* Items Builder */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                     <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Itens do Orçamento</label>
                     <div className="flex gap-2">
                        <select 
                          className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1 text-xs text-white"
                          onChange={e => { if(e.target.value) { addItem('product', e.target.value); e.target.value = ''; } }}
                        >
                          <option value="">+ Adicionar Produto</option>
                          {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                        <select 
                          className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1 text-xs text-white"
                          onChange={e => { if(e.target.value) { addItem('service', e.target.value); e.target.value = ''; } }}
                        >
                          <option value="">+ Adicionar Serviço</option>
                          {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                        <select 
                          className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1 text-xs text-white"
                          onChange={e => { if(e.target.value) { addItem('kit', e.target.value); e.target.value = ''; } }}
                        >
                          <option value="">+ Adicionar Kit</option>
                          {kits.map(k => <option key={k.id} value={k.id}>{k.name}</option>)}
                        </select>
                     </div>
                  </div>

                  <div className="border border-slate-800 rounded-2xl overflow-hidden">
                    <table className="w-full text-left bg-slate-800/30">
                      <thead className="bg-slate-800/50">
                        <tr>
                          <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase">Item</th>
                          <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase text-center">Qtde</th>
                          <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase text-center">Preço Uni.</th>
                          <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase text-right">Total</th>
                          <th className="w-10"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {formData.items.length === 0 && (
                          <tr><td colSpan={5} className="p-8 text-center text-slate-500 text-sm">Nenhum item adicionado ainda.</td></tr>
                        )}
                        {formData.items.map((item, index) => (
                          <tr key={index} className="text-white text-sm">
                            <td className="px-4 py-3 font-medium">{item.name} <span className="text-[10px] text-slate-500 ml-2 uppercase">({item.type})</span></td>
                            <td className="px-4 py-3 text-center">
                              <input 
                                type="number" 
                                className="w-12 bg-slate-900 border border-slate-700 rounded p-1 text-center" 
                                value={item.quantity} 
                                onChange={e => {
                                  const newItems = [...formData.items];
                                  newItems[index].quantity = parseInt(e.target.value) || 1;
                                  setFormData({...formData, items: newItems});
                                }}
                              />
                            </td>
                            <td className="px-4 py-3 text-center">{formatCurrency(item.price)}</td>
                            <td className="px-4 py-3 text-right font-bold">{formatCurrency(item.price * item.quantity)}</td>
                            <td className="px-4 py-3 text-right">
                              <button onClick={() => removeItem(index)} className="text-slate-500 hover:text-red-500"><Trash2 size={16}/></button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-3">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Status do Orçamento</label>
                    <select 
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-4 text-white appearance-none"
                      value={formData.status}
                      onChange={e => setFormData({...formData, status: e.target.value as QuoteStatus})}
                    >
                      {Object.values(QuoteStatus).map(status => (
                        <option key={status} value={status}>
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-3">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Validade</label>
                    <input 
                      type="date"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-4 text-white"
                      value={formData.validUntil}
                      onChange={e => setFormData({...formData, validUntil: e.target.value})}
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Observações</label>
                  <textarea 
                    rows={3} 
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-4 text-white"
                    placeholder="Inclua condições de pagamento, observações importantes, etc..."
                    value={formData.notes}
                    onChange={e => setFormData({...formData, notes: e.target.value})}
                  />
                  <p className="text-[10px] text-blue-500 font-bold uppercase italic">“Sistema completo instalado, configurado e testado pela SMARTTECH IoT.”</p>
                </div>
              </div>

              {/* Summary & Checkout */}
              <div className="bg-slate-800/40 border border-slate-800 rounded-3xl p-8 flex flex-col h-full sticky top-0">
                <h3 className="text-lg font-bold text-white mb-6 uppercase tracking-widest border-b border-slate-700 pb-4">Resumo</h3>
                
                <div className="space-y-4 flex-1">
                   <div className="flex justify-between text-slate-400">
                     <span className="text-sm">Subtotal</span>
                     <span className="font-bold">{formatCurrency(totals.total)}</span>
                   </div>
                   <div className="flex justify-between text-slate-400 items-center">
                     <span className="text-sm">Desconto</span>
                     <input 
                       type="number" 
                       className="w-20 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-right text-sm" 
                       value={formData.discount} 
                       onChange={e => setFormData({...formData, discount: parseFloat(e.target.value) || 0})}
                     />
                   </div>
                   <div className="flex justify-between text-slate-400">
                     <span className="text-sm">Custos Totais</span>
                     <span className="font-bold">{formatCurrency(totals.cost)}</span>
                   </div>
                   
                   <div className="pt-6 border-t border-slate-700 space-y-2">
                     <div className="flex justify-between text-white">
                       <span className="text-lg font-bold">Total Final</span>
                       <span className="text-2xl font-bold text-blue-500 tracking-tighter">{formatCurrency(finalTotal)}</span>
                     </div>
                     <div className="flex justify-between items-center bg-green-500/10 p-3 rounded-xl border border-green-500/20">
                       <span className="text-xs text-green-500 font-bold uppercase">Lucro Pro</span>
                       <span className="text-lg font-bold text-green-500 tracking-tighter">{formatCurrency(finalProfit)}</span>
                     </div>
                   </div>
                </div>

                <button 
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-2xl shadow-2xl transition-all shadow-blue-600/30 transform hover:-translate-y-1 active:translate-y-0 uppercase tracking-widest mt-8"
                >
                  Finalizar Proposta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
