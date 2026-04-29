import React, { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, query, orderBy, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Service } from '../types';
import { Wrench, Plus, Search, Edit, Trash2, X, Clock, DollarSign, Image as ImageIcon } from 'lucide-react';
import { formatCurrency } from '../lib/utils';
import ImageUpload from '../components/ImageUpload';

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingService, setEditingService] = useState<Service | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    category: '',
    description: '',
    minPrice: 0,
    maxPrice: 0,
    estimatedTime: '',
    imageUrl: ''
  });

  useEffect(() => {
    fetchServices();
  }, []);

  async function fetchServices() {
    try {
      const q = query(collection(db, 'services'), orderBy('name', 'asc'));
      const snap = await getDocs(q);
      setServices(snap.docs.map(d => ({ id: d.id, ...d.data() } as Service)));
    } catch (e) {
      console.error(e);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (editingService) {
      await updateDoc(doc(db, 'services', editingService.id), formData);
    } else {
      await addDoc(collection(db, 'services'), formData);
    }
    setIsModalOpen(false);
    setEditingService(null);
    fetchServices();
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-white">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tighter">Portfólio de Serviços</h1>
          <p className="text-slate-400 font-medium">Defina os valores e prazos dos seus serviços especializados.</p>
        </div>
        <button 
          onClick={() => { setEditingService(null); setFormData({ name: '', category: '', description: '', minPrice: 0, maxPrice: 0, estimatedTime: '', imageUrl: '' }); setIsModalOpen(true); }} 
          className="bg-blue-600 px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/30 active:scale-95 text-white"
        >
          <Plus /> Novo Serviço
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {services.map(s => (
          <div key={s.id} className="bg-slate-900 border border-slate-800 rounded-[32px] overflow-hidden flex flex-col group hover:border-blue-500/50 transition-all shadow-xl hover:shadow-2xl hover:shadow-blue-500/5">
            {/* Imagem do Serviço */}
            <div className="relative aspect-video bg-slate-800 overflow-hidden">
               {s.imageUrl ? (
                 <img src={s.imageUrl} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt={s.name} />
               ) : (
                 <div className="w-full h-full flex items-center justify-center text-slate-700">
                    <Wrench size={48}/>
                 </div>
               )}
               <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0">
                  <button onClick={() => { setEditingService(s); setFormData(s); setIsModalOpen(true); }} className="p-3 bg-slate-900/80 backdrop-blur-md text-white hover:bg-blue-600 rounded-2xl shadow-xl transition-all">
                    <Edit size={18} />
                  </button>
                  <button onClick={async () => { if(confirm('Excluir este serviço?')){ await deleteDoc(doc(db,'services',s.id)); fetchServices();}}} className="p-3 bg-slate-900/80 backdrop-blur-md text-white hover:bg-red-600 rounded-2xl shadow-xl transition-all">
                    <Trash2 size={18} />
                  </button>
               </div>
               <div className="absolute bottom-4 left-6">
                  <span className="bg-blue-600 text-white text-[10px] font-black uppercase px-3 py-1 rounded shadow-lg tracking-widest">
                    {s.category || 'Mão de Obra'}
                  </span>
               </div>
            </div>

            <div className="p-8">
              <h3 className="text-xl font-bold text-white mb-2 uppercase tracking-tight group-hover:text-blue-400 transition-colors">{s.name}</h3>
              <p className="text-sm text-slate-500 mb-6 line-clamp-2 leading-relaxed">{s.description || 'Descrição detalhada do serviço para o cliente.'}</p>
              
              <div className="flex items-center justify-between pt-6 border-t border-slate-800 mt-auto">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest leading-none">
                  <Clock size={16} className="text-blue-500" /> 
                  <span>~ {s.estimatedTime || 'N/A'}</span>
                </div>
                <div className="text-right leading-none">
                  <span className="text-[10px] font-black text-slate-600 uppercase block mb-1">Investimento</span>
                  <span className="text-xl font-black text-white">{formatCurrency(s.minPrice)}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[80] bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 p-10 rounded-[40px] w-full max-w-xl shadow-2xl relative overflow-hidden animate-in zoom-in duration-200">
            <div className="absolute top-0 left-0 w-1 h-32 bg-blue-600"></div>
            <div className="flex justify-between items-center mb-8">
               <h2 className="text-2xl font-black text-white uppercase tracking-tighter">{editingService ? 'Editar' : 'Novo'} Serviço</h2>
               <button onClick={() => setIsModalOpen(false)} className="text-slate-500 hover:text-white transition-colors">
                  <X size={28} />
               </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Upload de Imagem */}
              <div className="col-span-1">
                 <ImageUpload 
                   value={formData.imageUrl} 
                   onChange={(val) => setFormData({...formData, imageUrl: val})}
                   label="Apresentação Visual"
                   description="Dê cara aos seus serviços no portfólio."
                 />
              </div>

              <div className="space-y-4">
                <input required placeholder="Nome Comercial do Serviço" className="w-full bg-slate-800 border border-slate-700 p-4 rounded-2xl text-white focus:ring-2 focus:ring-blue-600 transition-all outline-none" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                <input required placeholder="Categoria (ex: Wi-Fi, Automação)" className="w-full bg-slate-800 border border-slate-700 p-4 rounded-2xl text-white focus:ring-2 focus:ring-blue-600 transition-all outline-none" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} />
                <textarea placeholder="Descrição focada na solução" rows={3} className="w-full bg-slate-800 border border-slate-700 p-4 rounded-2xl text-white focus:ring-2 focus:ring-blue-600 transition-all outline-none" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest ml-2">Preço Mínimo</label>
                    <input type="number" step="0.01" className="w-full bg-slate-800 border border-slate-700 p-4 rounded-2xl text-white focus:ring-2 focus:ring-blue-600 transition-all outline-none" value={formData.minPrice} onChange={e => setFormData({...formData, minPrice: parseFloat(e.target.value)})} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest ml-2">Preço Máximo</label>
                    <input type="number" step="0.01" className="w-full bg-slate-800 border border-slate-700 p-4 rounded-2xl text-white focus:ring-2 focus:ring-blue-600 transition-all outline-none" value={formData.maxPrice} onChange={e => setFormData({...formData, maxPrice: parseFloat(e.target.value)})} />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black text-slate-600 uppercase tracking-widest ml-2">Tempo Médio Estimado</label>
                  <input placeholder="ex: 2h 30min" className="w-full bg-slate-800 border border-slate-700 p-4 rounded-2xl text-white focus:ring-2 focus:ring-blue-600 transition-all outline-none" value={formData.estimatedTime} onChange={e => setFormData({...formData, estimatedTime: e.target.value})} />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-6 mt-4 border-t border-slate-800">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-2 text-slate-500 font-bold uppercase text-xs tracking-widest hover:text-white transition-colors">Cancelar</button>
                <button type="submit" className="bg-blue-600 px-10 py-4 rounded-2xl font-black text-white uppercase tracking-[0.2em] text-[10px] shadow-2xl shadow-blue-600/30 hover:bg-blue-700 active:scale-95 transition-all">
                  {editingService ? 'Atualizar' : 'Salvar'} Portfólio
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
