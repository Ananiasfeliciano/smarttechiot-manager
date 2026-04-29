import React, { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, query, orderBy, deleteDoc, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Supplier } from '../types';
import { Truck, Plus, Search, Edit, Trash2, X, Phone, Mail, Globe, Briefcase, Clock } from 'lucide-react';

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    document: '',
    contact: '',
    phone: '',
    email: '',
    website: '',
    productType: '',
    notes: ''
  });

  useEffect(() => {
    fetchSuppliers();
  }, []);

  async function fetchSuppliers() {
    setLoading(true);
    try {
      const q = query(collection(db, 'suppliers'), orderBy('name', 'asc'));
      const querySnapshot = await getDocs(q);
      const docs = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Supplier));
      setSuppliers(docs);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editingSupplier) {
        await updateDoc(doc(db, 'suppliers', editingSupplier.id), formData);
      } else {
        await addDoc(collection(db, 'suppliers'), formData);
      }
      setIsModalOpen(false);
      resetForm();
      fetchSuppliers();
    } catch (e) {
      console.error(e);
    }
  }

  function resetForm() {
    setFormData({
      name: '',
      document: '',
      contact: '',
      phone: '',
      email: '',
      website: '',
      productType: '',
      notes: ''
    });
    setEditingSupplier(null);
  }

  const filtered = suppliers.filter(s => s.name.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-white">Fornecedores</h1>
        <button onClick={() => { resetForm(); setIsModalOpen(true); }} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2">
          <Plus className="w-5 h-5" /> Novo Fornecedor
        </button>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5" />
          <input type="text" placeholder="Buscar fornecedor..." className="w-full bg-slate-800 border border-slate-700 rounded-xl py-3 pl-10 pr-4 text-white" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map(s => (
            <div key={s.id} className="bg-slate-800/50 border border-slate-700 p-6 rounded-xl relative group">
              <div className="flex justify-between items-start mb-4">
                <Truck className="w-8 h-8 text-blue-500" />
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => { setEditingSupplier(s); setFormData(s); setIsModalOpen(true); }} className="text-slate-400 hover:text-white p-1"><Edit className="w-4 h-4" /></button>
                  <button onClick={async () => { if(confirm('Excluir?')){ await deleteDoc(doc(db, 'suppliers', s.id)); fetchSuppliers(); } }} className="text-slate-400 hover:text-red-500 p-1"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
              <h3 className="text-lg font-bold text-white mb-1">{s.name}</h3>
              <p className="text-xs text-blue-400 mb-4 font-semibold uppercase">{s.productType}</p>
              
              <div className="space-y-2 text-sm text-slate-400">
                <div className="flex items-center gap-2"><Phone className="w-4 h-4" /> {s.phone || 'Sem fone'}</div>
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4" /> 
                  <a href={`mailto:${s.email}`} className="hover:text-blue-400 transition-colors">{s.email || 'Sem e-mail'}</a>
                </div>
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4" /> 
                  <a href={s.website?.startsWith('http') ? s.website : `https://${s.website}`} target="_blank" rel="noopener noreferrer" className="hover:text-blue-400 transition-colors">
                    {s.website || 'Sem site'}
                  </a>
                </div>
                {s.notes && (
                  <div className="mt-4 pt-4 border-t border-slate-700/50 space-y-2">
                    <div className="flex gap-2 text-[11px] text-slate-500 italic">
                      <Clock className="w-3 h-3 shrink-0 mt-0.5" />
                      <span className="line-clamp-3 leading-relaxed">{s.notes}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-2xl p-6">
             <h2 className="text-xl font-bold text-white mb-6 uppercase">{editingSupplier ? 'Editar' : 'Novo'} Fornecedor</h2>
             <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
               <div className="col-span-2"><label className="text-xs text-slate-500 uppercase font-bold">Nome</label>
               <input required className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} /></div>
               <div><label className="text-xs text-slate-500 uppercase font-bold">CNPJ</label>
               <input className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white" value={formData.document} onChange={e => setFormData({...formData, document: e.target.value})} /></div>
               <div><label className="text-xs text-slate-500 uppercase font-bold">Setor</label>
               <input className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white" value={formData.productType} onChange={e => setFormData({...formData, productType: e.target.value})} /></div>
               <div><label className="text-xs text-slate-500 uppercase font-bold">Fone</label>
               <input className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} /></div>
               <div><label className="text-xs text-slate-500 uppercase font-bold">Site</label>
               <input className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white" value={formData.website} onChange={e => setFormData({...formData, website: e.target.value})} /></div>
               <div><label className="text-xs text-slate-500 uppercase font-bold">E-mail</label>
               <input className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} /></div>
               <div className="col-span-2"><label className="text-xs text-slate-500 uppercase font-bold">Observações</label>
               <textarea rows={2} className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white" value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} /></div>
               <div className="col-span-2 flex justify-end gap-3 mt-4">
                 <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-2 text-slate-400">Cancelar</button>
                 <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-2 rounded-lg font-bold">Salvar</button>
               </div>
             </form>
          </div>
        </div>
      )}
    </div>
  );
}
