import { useState, useEffect } from 'react';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Product, Kit, Service } from '../types';
import { Search, Tag, Box, Wrench, Wifi, Shield, Home, ShoppingCart, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatCurrency, cn } from '../lib/utils';

export default function Catalog() {
  const [products, setProducts] = useState<Product[]>([]);
  const [kits, setKits] = useState<Kit[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | 'wifi' | 'security' | 'automation' | 'kits'>('all');

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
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
      setLoading(setLoading as any); // just to keep the type check happy if I don't use it yet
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
    
    if (activeCategory === 'all' || activeCategory === 'wifi') {
      allItems = [...allItems, ...products.filter(p => p.category?.toLowerCase().includes('wi-fi'))];
      allItems = [...allItems, ...services.filter(s => s.category?.toLowerCase().includes('wi-fi'))];
    }
    if (activeCategory === 'all' || activeCategory === 'security') {
      allItems = [...allItems, ...products.filter(p => p.category?.toLowerCase().includes('segur') || p.category?.toLowerCase().includes('câmer'))];
      allItems = [...allItems, ...services.filter(s => s.category?.toLowerCase().includes('segur'))];
    }
    if (activeCategory === 'all' || activeCategory === 'automation') {
      allItems = [...allItems, ...products.filter(p => p.category?.toLowerCase().includes('autom'))];
      allItems = [...allItems, ...services.filter(s => s.category?.toLowerCase().includes('autom'))];
    }
    if (activeCategory === 'all' || activeCategory === 'kits') {
      allItems = [...allItems, ...kits];
    }

    // fallback for items that don't match specifically but should be shown in 'all'
    if (activeCategory === 'all') {
      const shownIds = new Set(allItems.map(i => i.id));
      products.forEach(p => { if(!shownIds.has(p.id)) allItems.push(p); });
      services.forEach(s => { if(!shownIds.has(s.id)) allItems.push(s); });
    }

    return allItems.filter(item => 
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  const filteredItems = getFilteredItems();

  return (
    <div className="space-y-8 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black text-white uppercase tracking-tighter">Catálogo de Soluções</h1>
          <p className="text-slate-500">Apresente nossas tecnologias de forma profissional aos clientes.</p>
        </div>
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
                className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden group hover:border-blue-500/50 transition-all hover:shadow-2xl hover:shadow-blue-500/10 flex flex-col h-full"
              >
                {/* Imagem */}
                <div className="relative aspect-video overflow-hidden bg-slate-950 flex items-center justify-center">
                  {item.imageUrl ? (
                    <img 
                      src={item.imageUrl} 
                      alt={item.name}
                      className="max-w-full max-h-full object-contain group-hover:scale-110 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-700">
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
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Investimento</p>
                      <p className="text-xl font-black text-white">
                        {formatCurrency(item.salePrice || item.minPrice || 0)}
                        {item.minPrice && <span className="text-xs text-slate-500 ml-1 font-normal">Inicial</span>}
                      </p>
                    </div>
                    <div className="flex gap-2">
                       <button className="bg-slate-800 hover:bg-slate-700 text-white p-2 rounded-xl transition-colors">
                          <Info size={18} />
                       </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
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
