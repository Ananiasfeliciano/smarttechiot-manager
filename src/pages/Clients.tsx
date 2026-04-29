import React, { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, query, orderBy, deleteDoc, doc, updateDoc, serverTimestamp, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Client, ClientType, ClientStatus } from '../types';
import { 
  Plus, 
  Search, 
  MoreVertical, 
  UserPlus, 
  Phone, 
  Mail, 
  MapPin, 
  History, 
  Trash2, 
  Edit,
  Eye,
  X,
  Calendar,
  Clock,
  CheckCircle2
} from 'lucide-react';
import { cn, formatDate } from '../lib/utils';

export default function Clients() {
  const [clients, setClients] = useState<Client[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [selectedClientForHistory, setSelectedClientForHistory] = useState<Client | null>(null);
  const [historyData, setHistoryData] = useState<{
    quotes: any[];
    serviceOrders: any[];
    appointments: any[];
  }>({ quotes: [], serviceOrders: [], appointments: [] });
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    document: '',
    phone: '',
    email: '',
    address: '',
    type: ClientType.RESIDENTIAL,
    status: ClientStatus.ACTIVE,
    notes: '',
    logoUrl: ''
  });

  useEffect(() => {
    fetchClients();
  }, []);

  async function fetchClients() {
    setLoading(true);
    try {
      const q = query(collection(db, 'clients'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const docs = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Client));
      setClients(docs);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editingClient) {
        await updateDoc(doc(db, 'clients', editingClient.id), {
          ...formData,
          updatedAt: serverTimestamp()
        });
      } else {
        await addDoc(collection(db, 'clients'), {
          ...formData,
          createdAt: serverTimestamp()
        });
      }
      setIsModalOpen(false);
      resetForm();
      fetchClients();
    } catch (e) {
      console.error(e);
    }
  }

  function resetForm() {
    setFormData({
      name: '',
      document: '',
      phone: '',
      email: '',
      address: '',
      type: ClientType.RESIDENTIAL,
      status: ClientStatus.ACTIVE,
      notes: '',
      logoUrl: ''
    });
    setEditingClient(null);
  }

  async function handleDelete(id: string) {
    if (confirm('Tem certeza que deseja excluir este cliente?')) {
      await deleteDoc(doc(db, 'clients', id));
      fetchClients();
    }
  }

  async function fetchClientHistory(client: Client) {
    setSelectedClientForHistory(client);
    setLoadingHistory(true);
    try {
      const quotesQuery = query(collection(db, 'quotes'), where('clientId', '==', client.id));
      const osQuery = query(collection(db, 'service_orders'), where('clientId', '==', client.id));
      const appQuery = query(collection(db, 'appointments'), where('clientId', '==', client.id));

      const [quotesSnap, osSnap, appSnap] = await Promise.all([
        getDocs(quotesQuery),
        getDocs(osQuery),
        getDocs(appQuery)
      ]);

      setHistoryData({
        quotes: quotesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })),
        serviceOrders: osSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })),
        appointments: appSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }))
      });
    } catch (e) {
      console.error('Error fetching client history:', e);
    } finally {
      setLoadingHistory(false);
    }
  }

  const filteredClients = clients.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.document.includes(searchTerm) ||
    c.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">Clientes</h1>
          <p className="text-slate-400">Gerencie sua base de clientes residenciais e empresariais.</p>
        </div>
        <button 
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center justify-center gap-2 font-medium transition-all shadow-lg shadow-blue-600/20"
        >
          <UserPlus className="w-5 h-5" />
          Novo Cliente
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5" />
        <input 
          type="text" 
          placeholder="Buscar por nome, documento ou e-mail..."
          className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 pl-10 pr-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-800/50">
              <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Cliente</th>
              <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Contato</th>
              <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Tipo / Status</th>
              <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {loading ? (
              <tr><td colSpan={4} className="px-6 py-12 text-center text-slate-500">Caregando...</td></tr>
            ) : filteredClients.length === 0 ? (
              <tr><td colSpan={4} className="px-6 py-12 text-center text-slate-500">Nenhum cliente encontrado.</td></tr>
            ) : filteredClients.map(client => (
              <tr key={client.id} className="hover:bg-slate-800/30 transition-colors group">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    {client.logoUrl ? (
                      <img src={client.logoUrl} className="w-10 h-10 rounded-lg object-contain bg-white border border-slate-700" alt="" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-blue-500 font-bold border border-slate-700">
                        {client.name.charAt(0)}
                      </div>
                    )}
                    <div>
                      <div className="font-semibold text-white">{client.name}</div>
                      <div className="text-xs text-slate-500">{client.document || 'Sem CPF/CNPJ'}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-sm text-slate-300">
                      <Phone className="w-3.5 h-3.5 text-slate-500" />
                      {client.phone}
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-300">
                      <Mail className="w-3.5 h-3.5 text-slate-500" />
                      {client.email || 'N/A'}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-col gap-2">
                    <span className={cn(
                      "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium w-fit capitalize",
                      client.type === ClientType.RESIDENTIAL ? "bg-blue-900/30 text-blue-400" : "bg-purple-900/30 text-purple-400"
                    )}>
                      {client.type === 'residential' ? 'Residencial' : client.type === 'commercial' ? 'Comercial' : 'Empresarial'}
                    </span>
                    <span className={cn(
                      "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium w-fit capitalize",
                      client.status === ClientStatus.ACTIVE ? "bg-green-900/30 text-green-400" : client.status === ClientStatus.PROSPECT ? "bg-amber-900/30 text-amber-400" : "bg-red-900/30 text-red-400"
                    )}>
                      {client.status}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => fetchClientHistory(client)}
                      className="p-2 text-slate-400 hover:text-blue-500 rounded-lg hover:bg-slate-800"
                      title="Ver Histórico"
                    >
                      <History className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => { setEditingClient(client); setFormData(client); setIsModalOpen(true); }}
                      className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => handleDelete(client.id)}
                      className="p-2 text-slate-400 hover:text-red-500 rounded-lg hover:bg-slate-800"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button className="p-2 text-slate-400 hover:text-blue-500 rounded-lg hover:bg-slate-800">
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-800/20">
              <h2 className="text-xl font-bold text-white">{editingClient ? 'Editar Cliente' : 'Novo Cliente'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-slate-400">Nome Completo</label>
                  <input 
                    required
                    type="text" 
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all"
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-slate-400">CPF ou CNPJ</label>
                  <input 
                    type="text" 
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all"
                    value={formData.document}
                    onChange={e => setFormData({...formData, document: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-slate-400">WhatsApp / Telefone</label>
                  <input 
                    required
                    type="text" 
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all"
                    value={formData.phone}
                    onChange={e => setFormData({...formData, phone: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-slate-400">E-mail</label>
                  <input 
                    type="email" 
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all"
                    value={formData.email}
                    onChange={e => setFormData({...formData, email: e.target.value})}
                  />
                </div>
                <div className="col-span-2 space-y-1">
                  <label className="text-sm font-medium text-slate-400">Endereço Completo</label>
                  <input 
                    type="text" 
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all"
                    value={formData.address}
                    onChange={e => setFormData({...formData, address: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-slate-400">Tipo de Cliente</label>
                  <select 
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all"
                    value={formData.type}
                    onChange={e => setFormData({...formData, type: e.target.value as ClientType})}
                  >
                    <option value={ClientType.RESIDENTIAL}>Residencial</option>
                    <option value={ClientType.COMMERCIAL}>Comercial</option>
                    <option value={ClientType.ENTERPRISE}>Empresarial</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-slate-400">Status</label>
                  <select 
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all"
                    value={formData.status}
                    onChange={e => setFormData({...formData, status: e.target.value as ClientStatus})}
                  >
                    <option value={ClientStatus.ACTIVE}>Ativo</option>
                    <option value={ClientStatus.INACTIVE}>Inativo</option>
                    <option value={ClientStatus.PROSPECT}>Prospecto</option>
                  </select>
                </div>
                <div className="col-span-2 space-y-1">
                  <label className="text-sm font-medium text-slate-400">Logo do Cliente (Opcional)</label>
                  <div className="flex gap-4 items-center">
                    {formData.logoUrl && (
                      <div className="relative group">
                        <img src={formData.logoUrl} className="w-16 h-16 rounded-lg object-contain bg-white border border-slate-700" />
                        <button 
                          type="button"
                          onClick={() => setFormData({...formData, logoUrl: ''})}
                          className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    )}
                    <div className="flex-1">
                      <input 
                        type="file" 
                        accept="image/*"
                        className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all text-sm file:mr-4 file:py-1 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700 cursor-pointer"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setFormData({...formData, logoUrl: reader.result as string});
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                      <p className="text-[10px] text-slate-500 mt-1">Este logo aparecerá nos orçamentos e ordens de serviço deste cliente.</p>
                    </div>
                  </div>
                </div>
                <div className="col-span-2 space-y-1">
                  <label className="text-sm font-medium text-slate-400">Observações</label>
                  <textarea 
                    rows={3}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all"
                    value={formData.notes}
                    onChange={e => setFormData({...formData, notes: e.target.value})}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-all shadow-lg shadow-blue-600/20"
                >
                  Salvar Cliente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedClientForHistory && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-800/20">
              <div>
                <h2 className="text-xl font-bold text-white">Histórico do Cliente</h2>
                <p className="text-sm text-slate-400">{selectedClientForHistory.name}</p>
              </div>
              <button 
                onClick={() => setSelectedClientForHistory(null)} 
                className="text-slate-400 hover:text-white"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto space-y-8">
              {loadingHistory ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : (
                <>
                  {/* Appointments Section */}
                  <section className="space-y-6">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <h3 className="text-lg font-bold text-white flex items-center gap-2">
                         <Calendar className="w-5 h-5 text-blue-500" />
                         Agendamentos e Atendimentos
                      </h3>
                      <div className="flex gap-4 text-[10px] font-black uppercase tracking-widest text-slate-500">
                        <div className="flex items-center gap-1.5">
                          <div className="w-2 h-2 rounded-full bg-blue-500"></div> Próximos
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="w-2 h-2 rounded-full bg-slate-600"></div> Passados
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                      {historyData.appointments.length === 0 ? (
                        <p className="text-sm text-slate-500 bg-slate-800/20 p-4 rounded-xl border border-slate-800/50 italic">Nenhum registro de agenda encontrado para este cliente.</p>
                      ) : (
                        (() => {
                           const now = new Date();
                           const sorted = [...historyData.appointments].sort((a, b) => b.date.localeCompare(a.date));
                           const upcoming = sorted.filter(app => new Date(app.date + 'T' + app.startTime) >= now);
                           const past = sorted.filter(app => new Date(app.date + 'T' + app.startTime) < now);

                           return (
                             <div className="space-y-6">
                               {upcoming.length > 0 && (
                                 <div className="space-y-3">
                                   <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest bg-blue-500/10 px-2 py-0.5 rounded">Próximos Compromissos</span>
                                   {upcoming.map(app => (
                                     <div key={app.id} className="bg-blue-600/5 border border-blue-500/20 p-4 rounded-2xl flex items-center justify-between group hover:bg-blue-600/10 transition-all">
                                       <div className="flex items-center gap-4">
                                         <div className="w-10 h-10 rounded-xl bg-blue-600/20 flex flex-col items-center justify-center text-blue-400 font-bold">
                                           <span className="text-[10px] leading-none">{formatDate(app.date).split('/')[0]}</span>
                                           <span className="text-[8px] uppercase">{formatDate(app.date).split('/')[1]}</span>
                                         </div>
                                         <div>
                                           <div className="font-bold text-white group-hover:text-blue-400 transition-colors uppercase text-sm">{app.title}</div>
                                           <div className="text-xs text-slate-400 flex items-center gap-2">
                                             <Clock className="w-3 h-3" /> {app.startTime}
                                           </div>
                                         </div>
                                       </div>
                                       <span className="text-[9px] font-black uppercase tracking-widest px-2 py-1 bg-blue-500/20 text-blue-400 rounded-lg">Confirmado</span>
                                     </div>
                                   ))}
                                 </div>
                               )}

                               {past.length > 0 && (
                                 <div className="space-y-3">
                                   <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Histórico de Atendimentos</span>
                                   <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                     {past.map(app => (
                                       <div key={app.id} className="bg-slate-800/30 border border-slate-800/50 p-3 rounded-xl flex items-center justify-between opacity-80 hover:opacity-100 transition-all">
                                         <div className="flex items-center gap-3">
                                           <CheckCircle2 className="w-4 h-4 text-green-500/50" />
                                           <div>
                                             <div className="text-xs font-bold text-slate-300">{app.title}</div>
                                             <div className="text-[10px] text-slate-500">{formatDate(app.date)}</div>
                                           </div>
                                         </div>
                                         <span className={cn(
                                           "text-[8px] font-bold uppercase px-1.5 py-0.5 rounded",
                                           app.status === 'completed' ? "bg-green-500/10 text-green-500" : "bg-slate-700 text-slate-400"
                                         )}>
                                           {app.status}
                                         </span>
                                       </div>
                                     ))}
                                   </div>
                                 </div>
                                )}
                             </div>
                           )
                        })()
                      )}
                    </div>
                  </section>

                  {/* Quotes Section */}
                  <section className="space-y-4">
                    <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                       <Eye className="w-5 h-5 text-purple-500" />
                       Orçamentos Enviados
                    </h3>
                    <div className="grid grid-cols-1 gap-3">
                      {historyData.quotes.length === 0 ? (
                        <p className="text-sm text-slate-500 bg-slate-800/20 p-4 rounded-xl border border-slate-800/50">Nenhum orçamento enviado.</p>
                      ) : (
                        historyData.quotes.map(quote => (
                          <div key={quote.id} className="bg-slate-800/30 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
                            <div>
                              <div className="font-medium text-white">ORÇ #{quote.id.slice(0, 6).toUpperCase()}</div>
                              <div className="text-xs text-slate-400">Total: R$ {quote.totalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
                            </div>
                            <span className={cn(
                              "text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded",
                              quote.status === 'approved' ? "bg-green-500/10 text-green-500" : "bg-slate-500/10 text-slate-400"
                            )}>
                              {quote.status}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </section>

                  {/* Service Orders Section */}
                  <section className="space-y-4">
                    <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                       <MapPin className="w-5 h-5 text-amber-500" />
                       Ordens de Serviço (OS)
                    </h3>
                    <div className="grid grid-cols-1 gap-3">
                      {historyData.serviceOrders.length === 0 ? (
                        <p className="text-sm text-slate-500 bg-slate-800/20 p-4 rounded-xl border border-slate-800/50">Nenhuma OS registrada.</p>
                      ) : (
                        historyData.serviceOrders.map(os => (
                          <div key={os.id} className="bg-slate-800/30 border border-slate-800 p-4 rounded-xl flex items-center justify-between">
                            <div>
                              <div className="font-medium text-white">OS #{os.id.slice(0, 6).toUpperCase()}</div>
                              <div className="text-xs text-slate-400">{os.type} - {os.technician}</div>
                            </div>
                            <span className={cn(
                              "text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded",
                              os.status === 'completed' ? "bg-green-500/10 text-green-500" : "bg-blue-500/10 text-blue-400"
                            )}>
                              {os.status}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </section>
                </>
              )}
            </div>
            
            <div className="px-6 py-4 border-t border-slate-800 bg-slate-800/20">
              <button 
                onClick={() => setSelectedClientForHistory(null)}
                className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-medium transition-all"
              >
                Fechar Histórico
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
