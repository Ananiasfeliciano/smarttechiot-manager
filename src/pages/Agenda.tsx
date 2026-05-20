import React, { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, query, orderBy, deleteDoc, doc, updateDoc, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Appointment, Client, Service, AppointmentStatus } from '../types';
import { 
  Calendar as CalendarIcon, 
  Plus, 
  Search, 
  ChevronLeft, 
  ChevronRight, 
  Clock, 
  MapPin, 
  Phone,
  MoreVertical,
  CheckCircle2,
  XCircle,
  AlertCircle
} from 'lucide-react';
import { cn } from '../lib/utils';
import { format, addDays, startOfWeek, endOfWeek, eachDayOfInterval, isSameDay, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

import { OperationType, handleFirestoreError } from '../lib/firebase';

export default function Agenda() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  
  const [formData, setFormData] = useState({
    clientId: '',
    serviceId: '',
    title: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    startTime: '09:00',
    endTime: '10:00',
    notes: '',
    estimatedValue: 0,
    status: AppointmentStatus.SCHEDULED
  });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const [appSnap, clientSnap, serviceSnap] = await Promise.all([
        getDocs(query(collection(db, 'appointments'), orderBy('startTime', 'asc'))),
        getDocs(collection(db, 'clients')),
        getDocs(collection(db, 'services'))
      ]);

      setAppointments(appSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Appointment)));
      setClients(clientSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Client)));
      setServices(serviceSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Service)));
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, 'agenda_fetch');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const client = clients.find(c => c.id === formData.clientId);
      const service = services.find(s => s.id === formData.serviceId);
      
      const title = formData.title || `${service?.name || 'Serviço'} - ${client?.name}`;

      if (editingAppointment) {
        await updateDoc(doc(db, 'appointments', editingAppointment.id), {
          ...formData,
          title
        });
      } else {
        await addDoc(collection(db, 'appointments'), {
          ...formData,
          title,
          createdAt: new Date().toISOString()
        });
      }
      
      setIsModalOpen(false);
      resetForm();
      fetchData();
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'appointments');
    }
  }

  async function updateStatus(id: string, status: AppointmentStatus) {
    try {
      await updateDoc(doc(db, 'appointments', id), { status });
      fetchData();
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `appointments/${id}`);
    }
  }

  async function deleteAppointment(id: string) {
    if (confirm('Deseja realmente excluir este agendamento?')) {
      try {
        await deleteDoc(doc(db, 'appointments', id));
        fetchData();
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `appointments/${id}`);
      }
    }
  }

  function handleEdit(app: Appointment) {
    setEditingAppointment(app);
    setFormData({
      clientId: app.clientId,
      serviceId: app.serviceId || '',
      title: app.title,
      date: app.date,
      startTime: app.startTime,
      endTime: app.endTime,
      notes: app.notes,
      estimatedValue: app.estimatedValue || 0,
      status: app.status
    });
    setIsModalOpen(true);
  }

  function resetForm() {
    setFormData({
      clientId: '',
      serviceId: '',
      title: '',
      date: format(selectedDate, 'yyyy-MM-dd'),
      startTime: '09:00',
      endTime: '10:00',
      notes: '',
      estimatedValue: 0,
      status: AppointmentStatus.SCHEDULED
    });
    setEditingAppointment(null);
  }

  const weekDays = eachDayOfInterval({
    start: startOfWeek(selectedDate, { weekStartsOn: 0 }),
    end: endOfWeek(selectedDate, { weekStartsOn: 0 })
  });

  const filteredAppointments = appointments.filter(app => {
    const isDay = isSameDay(parseISO(app.date), selectedDate);
    const isStatus = statusFilter === 'all' || app.status === statusFilter;
    return isDay && isStatus;
  });

  const statusColors: Record<AppointmentStatus, string> = {
    [AppointmentStatus.SCHEDULED]: 'bg-slate-600',
    [AppointmentStatus.CONFIRMED]: 'bg-blue-500',
    [AppointmentStatus.COMPLETED]: 'bg-green-500',
    [AppointmentStatus.CANCELLED]: 'bg-red-500'
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white uppercase tracking-tighter flex items-center gap-3">
            <div className="bg-blue-600/20 p-2 rounded-2xl">
              <CalendarIcon className="text-blue-500" size={32} />
            </div>
            Agenda Mestra
          </h1>
          <p className="text-slate-400 font-medium">Logística e gestão de atendimentos SmartTech.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => { resetForm(); setIsModalOpen(true); }}
            className="bg-blue-600 px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center gap-2 hover:bg-blue-700 transition-all shadow-xl shadow-blue-600/30 active:scale-95"
          >
            <Plus size={18}/> Novo Agendamento
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Calendar & Filters */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-[40px] p-8 shadow-2xl relative overflow-hidden group">
             <div className="absolute -right-4 -top-4 w-32 h-32 bg-blue-600/10 rounded-full blur-3xl group-hover:bg-blue-600/20 transition-all"></div>
             
             <div className="flex items-center justify-between mb-8">
               <span className="text-sm font-black text-white uppercase tracking-widest">
                 {format(selectedDate, 'MMMM yyyy', { locale: ptBR })}
               </span>
               <div className="flex gap-1">
                 <button onClick={() => setSelectedDate(addDays(selectedDate, -7))} className="p-2.5 hover:bg-slate-800 rounded-xl text-slate-500 hover:text-white transition-all">
                   <ChevronLeft size={20} />
                 </button>
                 <button onClick={() => setSelectedDate(addDays(selectedDate, 7))} className="p-2.5 hover:bg-slate-800 rounded-xl text-slate-500 hover:text-white transition-all">
                   <ChevronRight size={20} />
                 </button>
               </div>
             </div>

             <div className="grid grid-cols-7 gap-2 mb-6">
               {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => (
                 <div key={i} className="text-[11px] font-black text-slate-600 text-center uppercase tracking-tighter">{d}</div>
               ))}
             </div>

             <div className="grid grid-cols-7 gap-3">
               {weekDays.map(day => (
                 <button 
                  key={day.toISOString()}
                  onClick={() => { setSelectedDate(day); setFormData(prev => ({ ...prev, date: format(day, 'yyyy-MM-dd') })); }}
                  className={cn(
                    "aspect-square rounded-[20px] flex flex-col items-center justify-center transition-all relative border-2",
                    isSameDay(day, selectedDate) 
                      ? "bg-blue-600 border-blue-400 text-white shadow-xl shadow-blue-600/30 scale-105 z-10" 
                      : "bg-slate-800/40 border-slate-800/20 hover:border-slate-700 text-slate-400 hover:text-slate-200"
                  )}
                 >
                   <span className="text-sm font-black">{format(day, 'd')}</span>
                   {appointments.some(app => isSameDay(parseISO(app.date), day)) && (
                     <span className={cn(
                       "w-1.5 h-1.5 rounded-full absolute bottom-2.5",
                       isSameDay(day, selectedDate) ? "bg-white" : "bg-blue-500"
                     )}></span>
                   )}
                 </button>
               ))}
             </div>
          </div>

          {/* Quick Filters */}
          <div className="bg-slate-900 border border-slate-800 rounded-[32px] p-6 space-y-3 shadow-xl">
             <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 px-2">Filtro de Status</h3>
             {[
               { id: 'all', label: 'Todos', color: 'bg-slate-700' },
               { id: AppointmentStatus.SCHEDULED, label: 'Agendados', color: 'bg-slate-600' },
               { id: AppointmentStatus.CONFIRMED, label: 'Confirmados', color: 'bg-blue-500' },
               { id: AppointmentStatus.COMPLETED, label: 'Finalizados', color: 'bg-green-500' }
             ].map(filter => (
               <button 
                key={filter.id}
                onClick={() => setStatusFilter(filter.id)}
                className={cn(
                  "w-full flex items-center gap-3 p-3 rounded-2xl transition-all font-bold text-xs",
                  statusFilter === filter.id ? "bg-slate-800 text-white border border-slate-700" : "text-slate-500 hover:text-slate-300"
                )}
               >
                 <div className={cn("w-2 h-2 rounded-full", filter.color)}></div>
                 {filter.label}
               </button>
             ))}
          </div>
        </div>

        {/* Right Column: Timeline/List */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h2 className="text-2xl font-black text-white uppercase tracking-tighter">
                {format(selectedDate, "EEEE, dd 'de' MMMM", { locale: ptBR })}
              </h2>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></div>
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Fluxo Operacional</span>
              </div>
            </div>
            
            <div className="bg-slate-900 border border-slate-800 px-4 py-2 rounded-2xl flex items-center gap-4 text-xs font-bold shadow-inner">
               <span className="text-slate-500">Capacidade:</span>
               <span className="text-white">{filteredAppointments.length} / 8</span>
            </div>
          </div>

          <div className="space-y-4 relative">
            {filteredAppointments.length === 0 ? (
              <div className="bg-slate-900/40 border border-slate-800 border-dashed rounded-[40px] p-24 text-center">
                 <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-6 text-slate-700">
                    <CalendarIcon size={40} />
                 </div>
                 <h3 className="text-white font-black uppercase text-sm tracking-widest mb-2">Janela Disponível</h3>
                 <p className="text-slate-500 text-sm max-w-xs mx-auto">Nenhum serviço mapeado para este dia. Aproveite para prospectar ou organizar o estoque.</p>
              </div>
            ) : (
              filteredAppointments.map(app => {
                const client = clients.find(c => c.id === app.clientId);
                return (
                  <div 
                    key={app.id} 
                    onClick={() => handleEdit(app)}
                    className="group relative cursor-pointer active:scale-[0.99] transition-all"
                  >
                    <div className={cn(
                      "absolute top-1/2 -left-3 w-1.5 h-1.5 rounded-full border-2 border-slate-950 z-10",
                      statusColors[app.status]
                    )}></div>
                    
                    <div className="bg-slate-900 border border-slate-800 rounded-[32px] p-6 hover:border-blue-500/60 transition-all shadow-xl hover:shadow-blue-500/10 relative overflow-hidden ml-2">
                      <div className="absolute top-0 right-0 p-6 opacity-0 group-hover:opacity-100 transition-opacity">
                        <MoreVertical size={20} className="text-slate-500" />
                      </div>

                      <div className="flex flex-col lg:flex-row gap-8">
                        {/* Time Block */}
                        <div className="flex lg:flex-col items-center justify-center bg-slate-800/20 rounded-3xl px-8 py-5 min-w-[140px] border border-slate-800/50 group-hover:bg-slate-800/50 transition-colors">
                           <Clock size={18} className="text-blue-500 mb-2 hidden lg:block" />
                           <span className="text-3xl font-black text-white tracking-widest leading-none">{app.startTime}</span>
                           <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-2">Check-in</span>
                        </div>

                        {/* Info Block */}
                        <div className="flex-1 space-y-4">
                           <div className="flex flex-wrap items-center gap-3">
                             <h3 className="text-2xl font-black text-white uppercase tracking-tighter group-hover:text-blue-400 transition-colors leading-none">{app.title}</h3>
                             <div className={cn(
                               "text-[9px] font-black uppercase tracking-[0.2em] px-3 py-1.5 rounded-full border flex items-center gap-2",
                               app.status === AppointmentStatus.COMPLETED ? "bg-green-500/10 text-green-500 border-green-500/20" :
                               app.status === AppointmentStatus.CANCELLED ? "bg-red-500/10 text-red-500 border-red-500/20" :
                               app.status === AppointmentStatus.CONFIRMED ? "bg-blue-500/10 text-blue-400 border-blue-500/20" :
                               "bg-slate-800 text-slate-500 border-slate-700"
                             )}>
                               <div className={cn("w-1.5 h-1.5 rounded-full", statusColors[app.status])}></div>
                               {app.status}
                             </div>
                           </div>

                           <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                              <div className="space-y-1.5">
                                <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest block">Cliente Master</span>
                                <div className="flex items-center gap-3 text-sm font-bold text-slate-300">
                                   <div className="w-6 h-6 rounded-lg bg-blue-600/20 flex items-center justify-center text-[11px] text-blue-500 font-black italic">
                                     {client?.name?.charAt(0)}
                                   </div>
                                   {client?.name}
                                </div>
                              </div>
                              <div className="space-y-1.5">
                                <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest block">Rede de Contato</span>
                                <div className="flex items-center gap-3 text-sm font-bold text-slate-300">
                                   <Phone size={14} className="text-slate-600" />
                                   {client?.phone}
                                </div>
                              </div>
                              <div className="space-y-1.5">
                                <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest block">Geolocalização</span>
                                <div className="flex items-center gap-3 text-sm font-bold text-slate-300 truncate">
                                   <MapPin size={14} className="text-slate-600 shrink-0" />
                                   <span className="truncate">{client?.address || 'Local Remoto / Pendente'}</span>
                                </div>
                              </div>
                              {app.estimatedValue > 0 && (
                                <div className="space-y-1.5">
                                  <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest block">Investimento Previsto</span>
                                  <div className="flex items-center gap-3 text-sm font-bold text-blue-400">
                                     <span className="font-mono text-sm">{new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(app.estimatedValue)}</span>
                                  </div>
                                </div>
                              )}
                           </div>
                        </div>

                        {/* Quick Action Button - Still keeping it for specific use */}
                        <div className="flex items-center" onClick={(e) => e.stopPropagation()}>
                           {app.status !== AppointmentStatus.COMPLETED && (
                             <button 
                              onClick={() => updateStatus(app.id, AppointmentStatus.COMPLETED)}
                              className="p-5 bg-green-500/10 text-green-500 hover:bg-green-600 hover:text-white rounded-3xl transition-all shadow-xl shadow-green-500/5 group/btn"
                              title="Finalizar Serviço"
                             >
                               <CheckCircle2 size={24} className="group-hover/btn:scale-110 transition-transform" />
                             </button>
                           )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Modal Enhanced */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[80] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-[40px] w-full max-w-xl p-10 shadow-2xl relative overflow-hidden h-auto max-h-[90vh] overflow-y-auto">
            <div className="absolute top-0 left-0 w-1 h-40 bg-blue-600"></div>
            
            <div className="flex justify-between items-center mb-10">
              <div className="space-y-1">
                <h2 className="text-2xl font-black text-white uppercase tracking-tighter">
                  {editingAppointment ? 'Ajustar Rota' : 'Nova Missão'}
                </h2>
                <div className="flex items-center gap-2">
                   <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                   <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Preenchimento Técnico</span>
                </div>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-600 hover:text-white transition-colors">
                <XCircle size={28} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="grid grid-cols-1 gap-8">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-3">Selecione o Cliente</label>
                  <select 
                    required 
                    className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-5 text-white focus:ring-2 focus:ring-blue-600 outline-none transition-all appearance-none text-sm font-bold"
                    value={formData.clientId}
                    onChange={e => setFormData({...formData, clientId: e.target.value})}
                  >
                    <option value="">Buscar na base de dados...</option>
                    {clients.map(c => (
                      <option key={c.id} value={c.id}>{c.name} ({c.type})</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-3">Data do Serviço</label>
                    <input 
                      type="date"
                      required
                      className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-5 text-white outline-none focus:ring-2 focus:ring-blue-600 font-bold"
                      value={formData.date}
                      onChange={e => setFormData({...formData, date: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-3">Status</label>
                    <select 
                      className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-5 text-white outline-none focus:ring-2 focus:ring-blue-600 font-bold"
                      value={formData.status}
                      onChange={e => setFormData({...formData, status: e.target.value as AppointmentStatus})}
                    >
                      <option value={AppointmentStatus.SCHEDULED}>Agendado</option>
                      <option value={AppointmentStatus.CONFIRMED}>Confirmado</option>
                      <option value={AppointmentStatus.COMPLETED}>Concluído</option>
                      <option value={AppointmentStatus.CANCELLED}>Cancelado</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-3">Hora Início</label>
                    <input 
                      type="time"
                      required
                      className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-5 text-white outline-none focus:ring-2 focus:ring-blue-600 font-bold"
                      value={formData.startTime}
                      onChange={e => setFormData({...formData, startTime: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-3">Hora Fim (Est.)</label>
                    <input 
                      type="time"
                      className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-5 text-white outline-none focus:ring-2 focus:ring-blue-600 font-bold"
                      value={formData.endTime}
                      onChange={e => setFormData({...formData, endTime: e.target.value})}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-3">Valor Estimado do Serviço (R$)</label>
                  <input 
                    type="number"
                    step="0.01"
                    placeholder="0,00"
                    className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-5 text-white outline-none focus:ring-2 focus:ring-blue-600 font-bold"
                    value={formData.estimatedValue || ''}
                    onChange={e => setFormData({...formData, estimatedValue: parseFloat(e.target.value) || 0})}
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-3">Título Personalizado (Opcional)</label>
                  <input 
                    placeholder="Deixe vazio para usar nome do serviço"
                    className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-5 text-white outline-none focus:ring-2 focus:ring-blue-600 font-bold"
                    value={formData.title}
                    onChange={e => setFormData({...formData, title: e.target.value})}
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block mb-3">Pautas / Instruções Técnicas</label>
                  <textarea 
                    rows={4}
                    placeholder="Ex: Levar escada 7 metros, cabo CAT6 azul..."
                    className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-5 text-white outline-none focus:ring-2 focus:ring-blue-600 text-sm"
                    value={formData.notes}
                    onChange={e => setFormData({...formData, notes: e.target.value})}
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row justify-between gap-4 pt-4 border-t border-slate-800 mt-6">
                {editingAppointment && (
                  <button 
                    type="button" 
                    onClick={() => deleteAppointment(editingAppointment.id)}
                    className="flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-red-500/10 text-red-500 font-bold uppercase text-[10px] tracking-widest hover:bg-red-500 hover:text-white transition-all order-last sm:order-first"
                  >
                    <AlertCircle size={16} /> Excluir
                  </button>
                )}
                <div className="flex gap-3 ml-auto">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-2 text-slate-500 font-bold uppercase text-[10px] tracking-widest hover:text-white transition-colors">Voltar</button>
                  <button type="submit" className="bg-blue-600 px-10 py-5 rounded-2xl font-black text-white uppercase tracking-[0.2em] text-[10px] shadow-2xl shadow-blue-600/30 hover:bg-blue-700 active:scale-95 transition-all">
                    {editingAppointment ? 'Salvar Alterações' : 'Agendar Serviço'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

