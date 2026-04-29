import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, orderBy, updateDoc, doc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Product, Kit, Service } from '../types';
import { Search, Tag, Box, Wrench, Wifi, Shield, Home, X, Edit2, Save, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatCurrency, cn } from '../lib/utils';
import ImageUpload from '../components/ImageUpload';

export default function Catalog() {
  const [products, setProducts] = useState<Product[]>([]);
  const [kits, setKits] = useState<Kit[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | 'wifi' | 'security' | 'automation' | 'kits'>('all');
  
  // State for editing
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({
    name: '',
    description: '',
    category: '',
    salePrice: 0,
    imageUrl: '',
    _type: 'products' as 'products' | 'services' | 'kits'
  });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      const [pSnap, kSnap, sSnap] = await Promise.all([
        getDocs(query(collection(db, 'products'), orderBy('name'))),
        getDocs(query(collection(db, 'kits'), orderBy('name'))),
        getDocs(query(collection(db, 'services'), orderBy('name')))
      ]);
      setProducts(pSnap.docs.map(d => ({ id: d.id, ...d.data() } as Product)));
      setKits(kSnap.docs.map(d => ({ id: d.id, ...d.data() } as Kit)));
      setServices(sSnap.docs.map(d => ({ id: d.id, ...d.data() } as Service)));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  const categories = [
    { id: 'all', label: 'Tudo', icon: Box },
    { id: 'wifi', label: 'Wi-Fi', icon: Wifi },
    { id: 'security', label: 'Segurança', icon: Shield },
    { id: 'automation', label: 'Automação', icon: Home },
    { id: 'kits', label: 'Kits Smart', icon: Tag },
  ];

  const getFilteredItems = () => {
    let allItems: any[] = [];
    
    // Assign type to help identify collection later
    const productsWithType = products.map(p => ({ ...p, _type: 'products' }));
    const servicesWithType = services.map(s => ({ ...s, _type: 'services' }));
    const kitsWithType = kits.map(k => ({ ...k, _type: 'kits' }));

    if (activeCategory === 'all' || activeCategory === 'wifi') {
      allItems = [...allItems, ...productsWithType.filter(p => p.category?.toLowerCase().includes('wi-fi'))];
      allItems = [...allItems, ...servicesWithType.filter(s => s.category?.toLowerCase().includes('wi-fi'))];
    }
    if (activeCategory === 'all' || activeCategory === 'security') {
      allItems = [...allItems, ...productsWithType.filter(p => p.category?.toLowerCase().includes('segur') || p.category?.toLowerCase().includes('câmer'))];
      allItems = [...allItems, ...servicesWithType.filter(s => s.category?.toLowerCase().includes('segur'))];
    }
    if (activeCategory === 'all' || activeCategory === 'automation') {
      allItems = [...allItems, ...productsWithType.filter(p => p.category?.toLowerCase().includes('autom'))];
      allItems = [...allItems, ...servicesWithType.filter(s => s.category?.toLowerCase().includes('autom'))];
    }
    if (activeCategory === 'all' || activeCategory === 'kits') {
      allItems = [...allItems, ...kitsWithType];
    }

    // fallback for items that don't match specifically but should be shown in 'all'
    if (activeCategory === 'all') {
      const shownIds = new Set(allItems.map(i => i.id));
      productsWithType.forEach(p => { if(!shownIds.has(p.id)) allItems.push(p); });
      servicesWithType.forEach(s => { if(!shownIds.has(s.id)) allItems.push(s); });
    }

    return allItems.filter(item => 
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  const handleEditClick = (item: any) => {
    setEditingItem(item);
    setEditFormData({
      name: item.name || '',
      description: item.description || '',
      category: item.category || '',
      salePrice: item.salePrice || item.minPrice || 0,
      imageUrl: item.imageUrl || '',
      _type: item._type
    });
    setIsEditModalOpen(true);
  };

  const handleAddNewClick = () => {
    setEditingItem(null);
    setEditFormData({
      name: '',
      description: '',
      category: '',
      salePrice: 0,
      imageUrl: '',
      _type: 'products'
    });
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const collectionName = editFormData._type;
      
      const itemData: any = {
        name: editFormData.name,
        description: editFormData.description,
        category: editFormData.category,
        imageUrl: editFormData.imageUrl,
        updatedAt: serverTimestamp()
      };

      if (collectionName === 'products' || collectionName === 'kits') {
        itemData.salePrice = editFormData.salePrice;
      } else if (collectionName === 'services') {
        itemData.minPrice = editFormData.salePrice;
      }

      if (editingItem) {
        const itemRef = doc(db, collectionName, editingItem.id);
        await updateDoc(itemRef, itemData);
      } else {
        itemData.createdAt = serverTimestamp();
        await addDoc(collection(db, collectionName), itemData);
      }

      setIsEditModalOpen(false);
      setEditingItem(null);
      fetchData();
    } catch (e) {
      console.error("Error saving item:", e);
    }
  };

  const filteredItems = getFilteredItems();

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black text-white uppercase tracking-tighter">Catálogo de Soluções</h1>
          <p className="text-slate-500">Gerencie e apresente suas tecnologias de forma profissional.</p>
        </div>
        <button 
          onClick={handleAddNewClick}
          className="bg-blue-600 hover:bg-blue-500 text-white px-8 py-4 rounded-2xl font-black flex items-center gap-3 transition-all shadow-xl shadow-blue-600/20 active:scale-95 uppercase tracking-widest text-sm"
        >
          <Plus size={20} />
          Novo Item
        </button>
      </div>

      {/* Categorias */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id as any)}
            className={cn(
              "flex items-center gap-2 px-6 py-3 rounded-2xl font-bold transition-all whitespace-nowrap border text-sm",
              activeCategory === cat.id 
                ? "bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-600/20" 
                : "bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700"
            )}
          >
            <cat.icon size={16} />
            {cat.label}
          </button>
        ))}
      </div>

      {/* Busca */}
      <div className="relative group max-w-2xl">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-500 transition-colors" size={20} />
        <input 
          type="text" 
          placeholder="O que você está procurando?"
          className="w-full bg-slate-900 border border-slate-800 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all font-medium"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Grid de Itens */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <AnimatePresence mode='popLayout'>
            {filteredItems.map((item, idx) => (
              <motion.div
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.2, delay: idx * 0.05 }}
                key={item.id}
                className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden group hover:border-blue-500/50 transition-all hover:shadow-2xl hover:shadow-blue-500/10 flex flex-col h-full relative"
              >
                {/* Botão Editar Flutuante */}
                <button 
                  onClick={() => handleEditClick(item)}
                  className="absolute top-4 left-4 z-10 bg-black/50 backdrop-blur-md text-white p-2 rounded-xl border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-blue-600 hover:border-blue-500"
                >
                  <Edit2 size={16} />
                </button>

                {/* Imagem */}
                <div className="relative aspect-video overflow-hidden bg-slate-950 flex items-center justify-center">
                  {item.imageUrl ? (
                    <img 
                      src={item.imageUrl} 
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-700 bg-slate-900/50">
                      <Box size={48} />
                    </div>
                  )}
                  <div className="absolute top-4 right-4">
                     <span className="bg-slate-900/80 backdrop-blur-md text-blue-400 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-white/10">
                        {item.category}
                     </span>
                  </div>
                </div>

                {/* Conteúdo */}
                <div className="p-6 space-y-4 flex-1 flex flex-col">
                  <div>
                    <h3 className="font-bold text-white text-lg leading-tight mb-2 group-hover:text-blue-400 transition-colors">
                      {item.name}
                    </h3>
                    <p className="text-slate-500 text-sm line-clamp-2 leading-relaxed">
                      {item.description || 'Nenhuma descrição disponível para este item.'}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-800 mt-auto flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Preço Sugerido</p>
                      <p className="text-xl font-black text-white font-mono">
                        {formatCurrency(item.salePrice || item.minPrice || 0)}
                        {item.minPrice && <span className="text-xs text-slate-500 ml-1 font-normal">Inicial</span>}
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Modal de Edição */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="bg-slate-900 border border-slate-800 rounded-[40px] w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl"
          >
            <div className="p-8 border-b border-slate-800 flex justify-between items-center bg-slate-800/20">
              <div className="flex items-center gap-4">
                <div className="bg-blue-600/20 p-3 rounded-2xl text-blue-500">
                  {editingItem ? <Wrench size={24} /> : <Plus size={24} />}
                </div>
                <div>
                  <h2 className="text-2xl font-black text-white uppercase tracking-tighter">
                    {editingItem ? 'Editar Item' : 'Novo Item no Catálogo'}
                  </h2>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                    {editingItem ? 'Personalize as informações do seu catálogo' : 'Adicione uma nova solução tecnológica'}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setIsEditModalOpen(false)}
                className="bg-slate-800 text-slate-400 hover:text-white p-3 rounded-2xl transition-all"
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-8 overflow-y-auto space-y-8">
              <div className="grid grid-cols-1 gap-8">
                <ImageUpload 
                  value={editFormData.imageUrl}
                  onChange={(val) => setEditFormData({...editFormData, imageUrl: val})}
                  label="Foto Real do Produto"
                  description="Use fotos de alta qualidade para um catálogo profissional"
                />

                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {!editingItem && (
                      <div className="space-y-2 col-span-1 md:col-span-2">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Tipo de Registro</label>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { id: 'products', label: 'Produto', icon: Box },
                            { id: 'services', label: 'Serviço', icon: Wrench },
                            { id: 'kits', label: 'Combo/Kit', icon: Tag },
                          ].map(type => (
                            <button
                              key={type.id}
                              type="button"
                              onClick={() => setEditFormData({...editFormData, _type: type.id as any})}
                              className={cn(
                                "flex items-center justify-center gap-2 p-4 rounded-2xl font-bold transition-all border text-xs",
                                editFormData._type === type.id 
                                  ? "bg-blue-600 border-blue-500 text-white shadow-lg" 
                                  : "bg-slate-800/50 border-slate-700 text-slate-400 hover:border-slate-600"
                              )}
                            >
                              <type.icon size={16} />
                              {type.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Nome do Item</label>
                      <input 
                        className="w-full bg-slate-800/50 border border-slate-700 rounded-2xl p-4 text-white focus:ring-2 focus:ring-blue-600 transition-all outline-none font-bold"
                        value={editFormData.name}
                        onChange={e => setEditFormData({...editFormData, name: e.target.value})}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Categoria</label>
                      <input 
                        className="w-full bg-slate-800/50 border border-slate-700 rounded-2xl p-4 text-white focus:ring-2 focus:ring-blue-600 transition-all outline-none"
                        value={editFormData.category}
                        onChange={e => setEditFormData({...editFormData, category: e.target.value})}
                        placeholder="Ex: Wi-Fi, Segurança, Automação"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Preço Sugerido (R$)</label>
                    <input 
                      type="number"
                      step="0.01"
                      className="w-full bg-slate-800/50 border border-slate-700 rounded-2xl p-4 text-white focus:ring-2 focus:ring-blue-600 transition-all outline-none font-mono text-lg"
                      value={editFormData.salePrice}
                      onChange={e => setEditFormData({...editFormData, salePrice: parseFloat(e.target.value)})}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Descrição Comercial</label>
                    <textarea 
                      rows={4}
                      className="w-full bg-slate-800/50 border border-slate-700 rounded-2xl p-4 text-white focus:ring-2 focus:ring-blue-600 transition-all outline-none resize-none leading-relaxed"
                      value={editFormData.description}
                      onChange={e => setEditFormData({...editFormData, description: e.target.value})}
                      placeholder="Descreva os benefícios desta solução para o cliente..."
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button 
                  type="submit"
                  className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-black py-5 rounded-[24px] transition-all flex items-center justify-center gap-3 shadow-xl shadow-blue-600/20 uppercase tracking-widest text-sm"
                >
                  {editingItem ? <Save size={20} /> : <Plus size={20} />}
                  {editingItem ? 'Salvar Alterações' : 'Cadastrar Item'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {!loading && filteredItems.length === 0 && (
        <div className="text-center py-20 bg-slate-900/50 rounded-3xl border border-dashed border-slate-800">
           <Box className="mx-auto text-slate-800 mb-4" size={64} />
           <p className="text-slate-500 font-medium tracking-tight">Nenhum item encontrado no catálogo com esses critérios.</p>
        </div>
      )}
    </div>
  );
}

