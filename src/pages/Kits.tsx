import React, { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, query, orderBy, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Kit } from '../types';
import { Briefcase, Plus, Search, Edit, Trash2, CheckCircle2, ShoppingCart, TrendingUp, XCircle, X } from 'lucide-react';
import { formatCurrency } from '../lib/utils';
import ImageUpload from '../components/ImageUpload';

export default function Kits() {
  const [kits, setKits] = useState<Kit[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingKit, setEditingKit] = useState<Kit | null>(null);
  const [newItem, setNewItem] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    items: [] as string[],
    costPrice: 0,
    salePrice: 0,
    description: '',
    category: '',
    imageUrl: ''
  });

  useEffect(() => {
    fetchKits();
  }, []);

  async function fetchKits() {
    try {
      const q = query(collection(db, 'kits'), orderBy('name', 'asc'));
      const snap = await getDocs(q);
      setKits(snap.docs.map(d => ({ id: d.id, ...d.data() } as Kit)));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editingKit) {
        await updateDoc(doc(db, 'kits', editingKit.id), formData);
      } else {
        await addDoc(collection(db, 'kits'), {
          ...formData,
          createdAt: new Date().toISOString()
        });
      }
      setIsModalOpen(false);
      resetForm();
      fetchKits();
    } catch (e) {
      console.error(e);
    }
  }

  async function handleDelete(id: string) {
    if (confirm('Tem certeza que deseja excluir esta solução?')) {
      await deleteDoc(doc(db, 'kits', id));
      fetchKits();
    }
  }

  function resetForm() {
    setFormData({
      name: '',
      items: [],
      costPrice: 0,
      salePrice: 0,
      description: '',
      category: '',
      imageUrl: ''
    });
    setEditingKit(null);
  }

  function addItem() {
    if (newItem.trim()) {
      setFormData({ ...formData, items: [...formData.items, newItem.trim()] });
      setNewItem('');
    }
  }

  function removeItem(index: number) {
    setFormData({ ...formData, items: formData.items.filter((_, i) => i !== index) });
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-white">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tighter">Kits Prontos</h1>
          <p className="text-slate-400 font-medium">Soluções pré-configuradas para venda rápida.</p>
        </div>
        <button 
          onClick={() => { resetForm(); setIsModalOpen(true); }} 
          className="bg-blue-600 px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/30 active:scale-95"
        >
          <Plus size={20}/> Novo Kit Solução
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {kits.map(kit => (
          <div key={kit.id} className="bg-slate-900 border border-slate-800 rounded-[32px] overflow-hidden flex flex-col group hover:border-blue-500/50 transition-all shadow-xl hover:shadow-2xl hover:shadow-blue-500/5">
            {/* Imagem do Kit */}
            <div className="relative aspect-[16/10] bg-slate-950 overflow-hidden flex items-center justify-center">
               {kit.imageUrl ? (
                 <img src={kit.imageUrl} className="max-w-full max-h-full object-contain group-hover:scale-105 transition-transform duration-700" alt={kit.name} />
               ) : (
                 <div className="w-full h-full flex items-center justify-center text-slate-700">
                    <Briefcase size={64} />
                 </div>
               )}
               <div className="absolute inset-0 bg-gradient-to-t from-slate-900/40 via-transparent to-transparent opacity-60"></div>
               <div className="absolute bottom-4 left-6">
                  <span className="bg-blue-600 text-white text-[10px] font-black uppercase px-3 py-1 rounded shadow-lg tracking-widest">
                    {kit.category || 'Pacote Smart'}
                  </span>
               </div>
               <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0">
                  <button 
                    onClick={() => { 
                      setEditingKit(kit); 
                      setFormData({ ...kit, items: kit.items || [] }); 
                      setIsModalOpen(true); 
                    }}
                    className="p-3 bg-slate-900/80 backdrop-blur-md text-white hover:bg-blue-600 rounded-2xl shadow-xl transition-all"
                  >
                    <Edit size={18} />
                  </button>
                  <button 
                    onClick={() => handleDelete(kit.id)}
                    className="p-3 bg-slate-900/80 backdrop-blur-md text-white hover:bg-red-600 rounded-2xl shadow-xl transition-all"
                  >
                    <Trash2 size={18} />
                  </button>
               </div>
            </div>

            <div className="p-8 flex-1">
              <h3 className="text-xl font-bold text-white mb-3 group-hover:text-blue-400 transition-colors uppercase tracking-tight">{kit.name}</h3>
              <p className="text-sm text-slate-500 mb-6 line-clamp-3 leading-relaxed">{kit.description}</p>
              
              <div className="space-y-3 mb-8">
                <p className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Itens inclusos:</p>
                {kit.items?.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs text-slate-400 font-medium bg-slate-800/50 p-2 rounded-lg border border-slate-800">
                    <CheckCircle2 size={12} className="text-green-500 shrink-0" /> {item}
                  </div>
                ))}
                {(!kit.items || kit.items.length === 0) && <p className="text-xs text-slate-600 italic">Personalizado para o cliente</p>}
              </div>
            </div>

            <div className="p-8 bg-slate-900 border-t border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Valor do Pacote</p>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-black text-white">{formatCurrency(kit.salePrice)}</span>
                  <span className="text-[10px] text-slate-600 font-bold">À VISTA</span>
                </div>
              </div>
              <div className="flex gap-2">
                 <button className="bg-blue-900/30 hover:bg-blue-600 text-blue-400 hover:text-white px-6 py-3 rounded-2xl font-bold transition-all shadow-inner flex items-center gap-2">
                    <ShoppingCart size={18}/>
                    Proposta
                 </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[80] bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-[40px] w-full max-w-2xl p-10 shadow-2xl relative overflow-hidden h-[90vh] overflow-y-auto scrollbar-hide">
               <div className="absolute top-0 left-0 w-1 h-32 bg-blue-600"></div>
               <div className="flex justify-between items-center mb-10">
                 <h2 className="text-2xl font-black text-white uppercase tracking-tighter">{editingKit ? 'Editar' : 'Novo'} Kit Estratégico</h2>
                 <button onClick={() => setIsModalOpen(false)} className="text-slate-500 hover:text-white transition-colors">
                    <XCircle size={24} />
                 </button>
               </div>

               <form onSubmit={handleSubmit} className="space-y-6">
                   {/* Upload de Imagem */}
                   <div className="col-span-1">
                      <ImageUpload 
                        value={formData.imageUrl} 
                        onChange={(val) => setFormData({...formData, imageUrl: val})}
                        label="Capa do Kit (Catálogo)"
                        description="Destaque sua solução com uma imagem de impacto."
                      />
                   </div>

                  <div className="space-y-4">
                    <div>
                       <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-2">Nome do Kit Comercial</label>
                       <input required placeholder="Ex: Wi-Fi Forte Casa Toda" className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-4 text-white focus:ring-2 focus:ring-blue-600 outline-none transition-all" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                    </div>
                    <div>
                       <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-2">Categoria</label>
                       <input required placeholder="Ex: Wi-Fi, Automação" className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-4 text-white focus:ring-2 focus:ring-blue-600 outline-none transition-all" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} />
                    </div>
                    <div>
                       <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-2">Descrição da Solução (Venda o Valor!)</label>
                       <textarea placeholder="Foque nos benefícios para o cliente..." rows={3} className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-4 text-white focus:ring-2 focus:ring-blue-600 outline-none transition-all" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
                    </div>

                    <div className="space-y-4">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Itens da Solução</label>
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          placeholder="Adicionar item (ex: 1x Roteador AX23)" 
                          className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-white outline-none focus:border-blue-600"
                          value={newItem}
                          onChange={(e) => setNewItem(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addItem())}
                        />
                        <button type="button" onClick={addItem} className="bg-blue-600 p-2 rounded-xl text-white"><Plus size={20}/></button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {formData.items.map((item, idx) => (
                          <div key={idx} className="bg-slate-800 text-white text-xs px-3 py-1 rounded-full flex items-center gap-2 border border-slate-700">
                            {item}
                            <button type="button" onClick={() => removeItem(idx)} className="text-slate-500 hover:text-red-500"><X size={14}/></button>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                         <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-2">Custo de Itens</label>
                         <input type="number" step="0.01" className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-4 text-white" value={formData.costPrice} onChange={e => setFormData({...formData, costPrice: parseFloat(e.target.value)})} />
                      </div>
                      <div>
                         <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-2">Preço de Venda</label>
                         <input type="number" step="0.01" className="w-full bg-slate-800 border border-blue-900 rounded-2xl p-4 text-white font-black text-lg text-blue-400" value={formData.salePrice} onChange={e => setFormData({...formData, salePrice: parseFloat(e.target.value)})} />
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex justify-end gap-3 pt-8 mt-4 border-t border-slate-800">
                    <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-2 text-slate-500 font-bold uppercase text-xs tracking-widest hover:text-white transition-colors">Descartar</button>
                    <button type="submit" className="bg-blue-600 px-10 py-4 rounded-2xl font-black text-white uppercase tracking-[0.2em] text-[10px] shadow-2xl shadow-blue-600/30 hover:bg-blue-700 active:scale-95 transition-all">
                       {editingKit ? 'Atualizar Solução' : 'Criar Pack Solução'}
                    </button>
                  </div>
               </form>
            </div>
        </div>
      )}
    </div>
  );
}
