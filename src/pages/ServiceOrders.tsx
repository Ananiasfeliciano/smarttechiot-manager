import React, { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, query, orderBy, where, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { ServiceOrder, OSStatus, Client, Product, Kit } from '../types';
import { ClipboardList, Plus, Search, CheckCircle, Clock, PlayCircle, XCircle, User, Wrench, ShieldCheck, MapPin, Eye, Send } from 'lucide-react';
import { cn, formatCurrency, formatDate } from '../lib/utils';

export default function ServiceOrders() {
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [kits, setKits] = useState<Kit[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const [editingOS, setEditingOS] = useState<ServiceOrder | null>(null);
  const [formData, setFormData] = useState({
    clientId: '',
    technician: '',
    type: '',
    problemDescription: '',
    solutionApplied: '',
    value: 0,
    cost: 0,
    itemsUsed: [] as any[],
    paymentMethod: '',
    status: OSStatus.SCHEDULED,
    date: new Date().toISOString()
  });

  const totals = formData.itemsUsed.reduce((acc, item) => ({
    total: acc.total + (item.price * item.quantity),
    cost: acc.cost + (item.cost * item.quantity)
  }), { total: 0, cost: 0 });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const q = query(collection(db, 'serviceOrders'), orderBy('date', 'desc'));
      const [oSnap, cSnap, pSnap, sSnap, kSnap] = await Promise.all([
        getDocs(q),
        getDocs(collection(db, 'clients')),
        getDocs(collection(db, 'products')),
        getDocs(collection(db, 'services')),
        getDocs(collection(db, 'kits'))
      ]);
      setOrders(oSnap.docs.map(d => ({ id: d.id, ...d.data() } as ServiceOrder)));
      setClients(cSnap.docs.map(d => ({ id: d.id, ...d.data() } as Client)));
      setProducts(pSnap.docs.map(d => ({ id: d.id, ...d.data() } as Product)));
      setServices(sSnap.docs.map(d => ({ id: d.id, ...d.data() } as any)));
      setKits(kSnap.docs.map(d => ({ id: d.id, ...d.data() } as Kit)));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const dataToSave = {
        ...formData,
        value: formData.value || totals.total,
        cost: totals.cost,
        updatedAt: serverTimestamp()
      };

      if (editingOS) {
        await updateDoc(doc(db, 'serviceOrders', editingOS.id), dataToSave);
      } else {
        await addDoc(collection(db, 'serviceOrders'), {
          ...dataToSave,
          createdAt: serverTimestamp()
        });
      }
      setIsModalOpen(false);
      setEditingOS(null);
      resetForm();
      fetchData();
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar Ordem de Serviço.');
    }
  }

  function resetForm() {
    setFormData({
      clientId: '',
      technician: '',
      type: '',
      problemDescription: '',
      solutionApplied: '',
      value: 0,
      cost: 0,
      itemsUsed: [],
      paymentMethod: '',
      status: OSStatus.SCHEDULED,
      date: new Date().toISOString()
    });
  }

  function handleEdit(os: ServiceOrder) {
    setEditingOS(os);
    setFormData({
      clientId: os.clientId,
      technician: os.technician || '',
      type: os.type || '',
      problemDescription: os.problemDescription || '',
      solutionApplied: os.solutionApplied || '',
      value: os.value || 0,
      cost: os.cost || 0,
      itemsUsed: os.itemsUsed || [],
      paymentMethod: os.paymentMethod || '',
      status: os.status,
      date: typeof os.date === 'object' && os.date.toDate ? os.date.toDate().toISOString() : os.date
    });
    setIsModalOpen(true);
  }

  const addItem = (type: 'product' | 'service' | 'kit', id: string) => {
    let item;
    if (type === 'product') item = products.find(p => p.id === id);
    if (type === 'service') item = services.find(s => s.id === id);
    if (type === 'kit') item = kits.find(k => k.id === id);

    if (item) {
      setFormData(prev => ({
        ...prev,
        itemsUsed: [...prev.itemsUsed, {
          id: item.id,
          name: item.name,
          type,
          price: (item as any).salePrice || (item as any).minPrice || 0,
          cost: (item as any).costPrice || 0,
          imageUrl: (item as any).imageUrl || '',
          quantity: 1
        }]
      }));
    }
  };

  const removeItem = (index: number) => {
    setFormData(prev => ({
      ...prev,
      itemsUsed: prev.itemsUsed.filter((_, i) => i !== index)
    }));
  };

  const [previewOS, setPreviewOS] = useState<ServiceOrder | null>(null);

  const shareOSOnWhatsApp = (os: ServiceOrder) => {
    const client = clients.find(c => c.id === os.clientId);
    const itemsText = os.itemsUsed?.map(i => `- ${i.quantity}x ${i.name}`).join('%0A') || '';
    const message = `Olá ${client?.name || ''}! Ref: OS #${os.id.slice(-6).toUpperCase()}%0A%0A*Relatório de Serviço SMARTECH IoT*%0A%0A*Tipo:* ${os.type}%0A*Status:* ${os.status}%0A*Técnico:* ${os.technician}%0A%0A*Itens/Equipamentos:*%0A${itemsText}%0A%0A*Serviço Executado:* ${os.solutionApplied || 'Aguardando execução'}%0A%0A*Valor:* ${formatCurrency(os.value || 0)}%0A%0A_SMARTTECH IoT - Conectividade e Inteligência._`;
    window.open(`https://wa.me/${client?.phone?.replace(/\D/g, '')}?text=${message}`, '_blank');
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-white">Ordens de Serviço</h1>
        <button onClick={() => setIsModalOpen(true)} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2">
          <Plus /> Nova OS
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {orders.map(os => {
          const client = clients.find(c => c.id === os.clientId);
          return (
            <div key={os.id} className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col group hover:border-blue-500/50 transition-all">
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div className={cn(
                    "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5",
                    os.status === OSStatus.COMPLETED ? "bg-green-600/20 text-green-500" :
                    os.status === OSStatus.IN_PROGRESS ? "bg-blue-600/20 text-blue-500" :
                    os.status === OSStatus.SCHEDULED ? "bg-amber-600/20 text-amber-500" :
                    "bg-slate-800 text-slate-500"
                  )}>
                    {os.status === OSStatus.IN_PROGRESS ? <PlayCircle className="w-3 h-3 animate-pulse"/> : <Clock className="w-3 h-3" />}
                    {os.status}
                  </div>
                  <span className="text-[10px] font-mono text-slate-600">OS #{os.id.slice(-6).toUpperCase()}</span>
                </div>

                <h3 className="text-xl font-bold text-white mb-1 group-hover:text-blue-400 transition-colors">{client?.name || '---'}</h3>
                <div className="flex items-center gap-4 text-xs text-slate-500 mb-6 font-medium">
                  <div className="flex items-center gap-1"><User className="w-3.5 h-3.5" /> Técnico: {os.technician || 'A definir'}</div>
                  <div className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {client?.address?.split(',')[0] || 'Local N/D'}</div>
                </div>

                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/50 mb-6">
                  <span className="text-[10px] font-bold text-slate-600 uppercase block mb-1">Problema / Chamado</span>
                  <p className="text-sm text-slate-300 line-clamp-1">{os.problemDescription || 'Nenhum detalhe informado.'}</p>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                    <div className="text-xs text-slate-500">{formatDate(os.date)}</div>
                    <div className="flex gap-2">
                        <button 
                          onClick={() => handleEdit(os)}
                          className="bg-slate-800 hover:bg-slate-700 text-slate-300 p-2 rounded-lg" title="Editar OS"
                        >
                          <Wrench size={18} />
                        </button>
                        <button 
                          onClick={() => setPreviewOS(os)}
                          className="bg-slate-800 hover:bg-slate-700 text-slate-300 p-2 rounded-lg" title="Ver OS Completa"
                        >
                          <Eye size={18} />
                        </button>
                        {os.status !== OSStatus.COMPLETED && (
                          <button 
                            onClick={async () => { await updateDoc(doc(db, 'serviceOrders', os.id), { status: OSStatus.COMPLETED }); fetchData(); }}
                            className="bg-green-600/10 hover:bg-green-600/20 text-green-500 p-2 rounded-lg transition-all" title="Finalizar OS"
                          >
                            <CheckCircle size={18} />
                          </button>
                        )}
                    </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal de Preview OS (Documento Técnico) */}
      {previewOS && (
        <div className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 w-full max-w-4xl rounded-3xl overflow-hidden flex flex-col shadow-2xl">
            <div className="p-8 md:p-12 space-y-8 overflow-y-auto max-h-[85vh]">
              {/* Header OS */}
              <div className="flex flex-col md:flex-row justify-between items-start gap-6 border-b-4 border-slate-900 pb-8">
                <div className="flex flex-row items-center gap-6">
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-3">
                      <img src="/logo.png" className="h-16 object-contain" alt="SmartTech IoT" onError={(e) => (e.currentTarget.style.display = 'none')} />
                      <div className="flex items-center gap-2 logo-fallback">
                        <div className="w-12 h-12 bg-slate-900 rounded-xl flex items-center justify-center font-bold text-2xl text-white">S</div>
                        <span className="font-bold text-3xl tracking-tight text-slate-900">SMARTTECH <span className="text-blue-600">IoT</span></span>
                      </div>
                    </div>
                    <div>
                      <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">ORDEM DE SERVIÇO</h2>
                      <p className="text-slate-500 font-bold bg-slate-100 inline-block px-3 py-1 rounded-full mt-1">Nº {previewOS.id.slice(-6).toUpperCase()}</p>
                    </div>
                  </div>

                  {clients.find(c => c.id === previewOS.clientId)?.logoUrl && (
                    <div className="pl-6 border-l-2 border-slate-200">
                       <img src={clients.find(c => c.id === previewOS.clientId)?.logoUrl} className="h-20 object-contain" alt="Logo Cliente" />
                    </div>
                  )}
                </div>
                <div className="text-right space-y-4">
                   <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Informações do Cliente</p>
                    <p className="text-xl font-bold text-slate-900">{clients.find(c => c.id === previewOS.clientId)?.name}</p>
                    <p className="text-sm text-slate-500">{clients.find(c => c.id === previewOS.clientId)?.address}</p>
                   </div>
                   <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Data da OS</p>
                    <p className="text-sm font-bold text-slate-900">{formatDate(previewOS.date)}</p>
                   </div>
                </div>
              </div>

              {/* Corpo do Documento */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                 <div className="lg:col-span-2 space-y-8">
                    <div>
                      <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                        <Wrench size={14}/> Detalhamento Técnico
                      </h3>
                      <div className="bg-slate-50 p-6 rounded-2xl grid grid-cols-2 gap-4">
                         <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase block">Tipo de Serviço</span>
                            <p className="font-bold text-slate-800">{previewOS.type || 'Geral'}</p>
                         </div>
                         <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase block">Técnico Responsável</span>
                            <p className="font-bold text-slate-800">{previewOS.technician || '---'}</p>
                         </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Descrição do Chamado / Problema</h3>
                      <div className="border border-slate-100 p-6 rounded-2xl bg-white shadow-sm italic text-slate-600">
                         "{previewOS.problemDescription}"
                      </div>
                    </div>

                    <div>
                      <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">Materiais e Equipamentos Utilizados</h3>
                      <div className="border border-slate-100 rounded-2xl overflow-hidden">
                        <table className="w-full text-sm">
                          <thead className="bg-slate-50 text-slate-400 uppercase text-[10px] font-black">
                            <tr>
                              <th className="px-6 py-3 text-left">Item</th>
                              <th className="px-6 py-3 text-center">Qtd</th>
                              <th className="px-6 py-3 text-right">Valor Unit.</th>
                              <th className="px-6 py-3 text-right">Total</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {previewOS.itemsUsed?.map((item: any, i: number) => (
                              <tr key={i}>
                                <td className="px-6 py-4">
                                   <div className="flex items-center gap-3">
                                      <div className="w-10 h-10 rounded-lg bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                                         {item.imageUrl ? (
                                           <img src={item.imageUrl} className="w-full h-full object-cover" alt="" />
                                         ) : (
                                           <div className="w-full h-full flex items-center justify-center text-slate-300">
                                              <Wrench size={16} />
                                           </div>
                                         )}
                                      </div>
                                      <div className="font-bold text-slate-800">{item.name}</div>
                                   </div>
                                </td>
                                <td className="px-6 py-4 text-center text-slate-600">{item.quantity}un</td>
                                <td className="px-6 py-4 text-right text-slate-500">{formatCurrency(item.price)}</td>
                                <td className="px-6 py-4 text-right font-bold">{formatCurrency(item.price * item.quantity)}</td>
                              </tr>
                            ))}
                            {(!previewOS.itemsUsed || previewOS.itemsUsed.length === 0) && (
                              <tr>
                                <td colSpan={4} className="px-6 py-8 text-center text-slate-400 italic">Nenhum item registrado nesta O.S.</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                 </div>

                 <div className="space-y-8">
                    <div>
                      <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                        <ShieldCheck size={14} className="text-green-600" /> Solução Realizada
                      </h3>
                      <div className="bg-green-50/30 border border-green-100 p-6 rounded-2xl min-h-[150px]">
                         <p className="text-slate-700 font-medium whitespace-pre-wrap leading-relaxed">{previewOS.solutionApplied || 'Técnico ainda não registrou a solução final.'}</p>
                      </div>
                    </div>

                    <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-xl space-y-4">
                       <div className="flex justify-between items-center border-b border-white/10 pb-4">
                          <span className="text-xs font-bold text-slate-400 uppercase">Total do Serviço</span>
                          <span className="text-2xl font-black">{formatCurrency(previewOS.value || 0)}</span>
                       </div>
                       <div className="flex justify-between items-center text-sm">
                          <span className="text-slate-400">Pagamento:</span>
                          <span className="font-bold">{previewOS.paymentMethod || 'A definir'}</span>
                       </div>
                       <div className="flex justify-between items-center text-sm">
                          <span className="text-slate-400">Status O.S.:</span>
                          <span className={cn(
                            "px-2 py-0.5 rounded-full text-[9px] font-black uppercase",
                            previewOS.status === OSStatus.COMPLETED ? "bg-green-500" : "bg-blue-500"
                          )}>
                            {previewOS.status}
                          </span>
                       </div>
                    </div>

                    <div className="p-6 border border-slate-100 rounded-2xl space-y-3">
                       <h4 className="text-[10px] font-black text-slate-400 uppercase">Termos e Garantia</h4>
                       <p className="text-[9px] text-slate-500 leading-tight">
                         A SMARTTECH IoT garante os serviços realizados por 90 dias contra defeitos de instalação. Equipamentos possuem garantia do fabricante. Não nos responsabilizamos por mal uso ou danos elétricos externos.
                       </p>
                    </div>
                 </div>
              </div>

              {/* Assinaturas */}
              <div className="grid grid-cols-2 gap-12 pt-16 border-t border-slate-100">
                 <div className="text-center pt-8 border-t border-slate-200">
                    <p className="text-xs font-bold text-slate-400 uppercase mb-1">Assinatura do Técnico</p>
                    <p className="text-sm font-medium text-slate-900">{previewOS.technician}</p>
                 </div>
                 <div className="text-center pt-8 border-t border-slate-200">
                    <p className="text-xs font-bold text-slate-400 uppercase mb-1">Assinatura do Cliente</p>
                    <p className="text-sm font-medium text-slate-900">{clients.find(c => c.id === previewOS.clientId)?.name}</p>
                 </div>
              </div>
            </div>

            <div className="p-8 bg-slate-50 border-t border-slate-100 flex flex-col md:flex-row gap-4">
              <button 
                onClick={() => shareOSOnWhatsApp(previewOS)}
                className="flex-1 bg-slate-900 hover:bg-black text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-3 transition-all"
              >
                <Send size={20}/> Compartilhar Comprovante
              </button>
              <button 
                onClick={() => setPreviewOS(null)}
                className="px-8 py-4 text-slate-500 font-bold hover:text-slate-900"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-[70] bg-black/80 flex items-center justify-center p-4">
           <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-8">
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-bold text-white uppercase tracking-tighter">
                  {editingOS ? 'Editar Ordem de Serviço' : 'Abertura de O.S.'}
                </h2>
                <button onClick={() => { setIsModalOpen(false); setEditingOS(null); resetForm(); }} className="text-slate-500 hover:text-white">
                  <XCircle size={24} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="col-span-1 md:col-span-2">
                       <label className="text-xs font-bold text-slate-500 uppercase block mb-2">Cliente</label>
                       <select required className="w-full bg-slate-800 p-4 rounded-xl text-white outline-none ring-1 ring-slate-700 focus:ring-blue-600" value={formData.clientId} onChange={e => setFormData({...formData, clientId: e.target.value})}>
                          <option value="">Selecione...</option>
                          {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                       </select>
                    </div>
                    <div>
                       <label className="text-xs font-bold text-slate-500 uppercase block mb-2">Técnico Responsável</label>
                       <input required className="w-full bg-slate-800 p-4 rounded-xl text-white outline-none ring-1 ring-slate-700" value={formData.technician} onChange={e => setFormData({...formData, technician: e.target.value})} />
                    </div>
                    <div>
                       <label className="text-xs font-bold text-slate-500 uppercase block mb-2">Tipo de Serviço</label>
                       <input required className="w-full bg-slate-800 p-4 rounded-xl text-white outline-none ring-1 ring-slate-700" value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})} />
                    </div>
                    <div>
                       <label className="text-xs font-bold text-slate-500 uppercase block mb-2">Status</label>
                       <select className="w-full bg-slate-800 p-4 rounded-xl text-white outline-none ring-1 ring-slate-700" value={formData.status} onChange={e => setFormData({...formData, status: e.target.value as OSStatus})}>
                          {Object.values(OSStatus).map(s => <option key={s} value={s}>{s}</option>)}
                       </select>
                    </div>
                    <div>
                       <label className="text-xs font-bold text-slate-500 uppercase block mb-2">Data</label>
                       <input type="datetime-local" className="w-full bg-slate-800 p-4 rounded-xl text-white outline-none ring-1 ring-slate-700" value={formData.date.slice(0, 16)} onChange={e => setFormData({...formData, date: e.target.value})} />
                    </div>
                    <div className="col-span-1 md:col-span-2">
                       <label className="text-xs font-bold text-slate-500 uppercase block mb-2">Descrição do Chamado</label>
                       <textarea rows={3} className="w-full bg-slate-800 p-4 rounded-xl text-white outline-none ring-1 ring-slate-700" value={formData.problemDescription} onChange={e => setFormData({...formData, problemDescription: e.target.value})} />
                    </div>
                    
                    <div className="col-span-1 md:col-span-2">
                       <label className="text-xs font-bold text-slate-500 uppercase block mb-2 text-blue-500">Materiais e Equipamentos Utilizados</label>
                       <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                          <select className="bg-slate-800 border border-slate-700 p-3 rounded-xl text-xs text-white outline-none" onChange={e => addItem('product', e.target.value)}>
                             <option value="">+ Adicionar Produto</option>
                             {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                          </select>
                          <select className="bg-slate-800 border border-slate-700 p-3 rounded-xl text-xs text-white outline-none" onChange={e => addItem('service', e.target.value)}>
                             <option value="">+ Adicionar Serviço</option>
                             {services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                          </select>
                          <select className="bg-slate-800 border border-slate-700 p-3 rounded-xl text-xs text-white outline-none" onChange={e => addItem('kit', e.target.value)}>
                             <option value="">+ Adicionar Kit</option>
                             {kits.map(k => <option key={k.id} value={k.id}>{k.name}</option>)}
                          </select>
                       </div>

                       <div className="space-y-2 max-h-[150px] overflow-y-auto pr-2">
                          {formData.itemsUsed.map((item, index) => (
                             <div key={index} className="flex items-center justify-between bg-slate-800/50 p-3 rounded-xl border border-slate-700">
                                <div className="flex-1 min-w-0">
                                   <p className="text-xs font-bold text-white truncate">{item.name}</p>
                                   <p className="text-[10px] text-slate-500 uppercase">{item.type} • {formatCurrency(item.price)}/un</p>
                                </div>
                                <div className="flex items-center gap-3">
                                   <input 
                                      type="number" 
                                      className="w-12 bg-slate-900 border border-slate-700 text-center text-xs py-1 rounded" 
                                      value={item.quantity} 
                                      onChange={e => {
                                         const newItems = [...formData.itemsUsed];
                                         newItems[index].quantity = Math.max(1, parseInt(e.target.value) || 1);
                                         setFormData({...formData, itemsUsed: newItems});
                                      }}
                                   />
                                   <button 
                                      type="button" 
                                      onClick={() => removeItem(index)}
                                      className="text-red-500 hover:bg-red-500/10 p-1.5 rounded-lg"
                                   >
                                      <XCircle size={16} />
                                   </button>
                                </div>
                             </div>
                          ))}
                          {formData.itemsUsed.length === 0 && (
                             <p className="text-center py-4 text-xs text-slate-600 italic">Nenhum item adicionado ainda.</p>
                          )}
                       </div>
                       
                       <div className="mt-4 p-3 bg-blue-600/5 border border-blue-600/20 rounded-xl flex justify-between items-center">
                          <span className="text-[10px] font-bold text-blue-400 uppercase">Subtotal dos Itens</span>
                          <span className="text-sm font-black text-white">{formatCurrency(totals.total)}</span>
                       </div>
                    </div>

                    {/* Campos Técnicos Adicionais */}
                    <div className="col-span-1 md:col-span-2 pt-4 border-t border-slate-800">
                       <h3 className="text-blue-500 font-bold mb-4 uppercase text-xs tracking-widest">Encerramento e Detalhamento</h3>
                    </div>
                    
                    <div className="col-span-1 md:col-span-2">
                       <label className="text-xs font-bold text-slate-500 uppercase block mb-2">Solução Aplicada / Relatório Técnico</label>
                       <textarea rows={4} className="w-full bg-slate-800 p-4 rounded-xl text-white outline-none ring-1 ring-slate-700" value={formData.solutionApplied} onChange={e => setFormData({...formData, solutionApplied: e.target.value})} placeholder="Descreva o que foi realizado..." />
                    </div>
                    
                    <div>
                       <label className="text-xs font-bold text-slate-500 uppercase block mb-2">Valor Total do Serviço (R$)</label>
                       <input type="number" className="w-full bg-slate-800 p-4 rounded-xl text-white outline-none ring-1 ring-slate-700" value={formData.value} onChange={e => setFormData({...formData, value: Number(e.target.value)})} />
                    </div>
                    <div>
                       <label className="text-xs font-bold text-slate-500 uppercase block mb-2">Forma de Pagamento</label>
                       <select className="w-full bg-slate-800 p-4 rounded-xl text-white outline-none ring-1 ring-slate-700" value={formData.paymentMethod} onChange={e => setFormData({...formData, paymentMethod: e.target.value})}>
                          <option value="">A definir</option>
                          <option value="Pix">Pix</option>
                          <option value="Cartão de Crédito">Cartão de Crédito</option>
                          <option value="Dinheiro">Dinheiro</option>
                          <option value="Boleto">Boleto</option>
                       </select>
                    </div>
                 </div>
                 <div className="flex justify-end gap-3 mt-8">
                    <button type="button" onClick={() => { setIsModalOpen(false); setEditingOS(null); resetForm(); }} className="text-slate-400 font-bold uppercase py-2 px-6">Cancelar</button>
                    <button type="submit" className="bg-blue-600 px-8 py-3 rounded-xl font-black text-white uppercase tracking-widest shadow-xl shadow-blue-600/30">
                       {editingOS ? 'Salvar Alterações' : 'Lançar Ordem'}
                    </button>
                 </div>
              </form>
           </div>
        </div>
      )}
    </div>
  );
}
