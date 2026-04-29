import React, { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, query, orderBy, deleteDoc, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Product } from '../types';
import { 
  Plus, 
  Search, 
  Package, 
  DollarSign, 
  Tag, 
  Layers, 
  Trash2, 
  Edit, 
  X,
  AlertTriangle,
  History,
  TrendingUp,
  Clock
} from 'lucide-react';
import { cn, formatCurrency } from '../lib/utils';
import ImageUpload from '../components/ImageUpload';

export default function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    category: '',
    costPrice: 0,
    salePrice: 0,
    stock: 0,
    description: '',
    imageUrl: '',
    status: 'active' as 'active' | 'inactive',
    supplierId: ''
  });

  useEffect(() => {
    fetchProducts();
  }, []);

  async function fetchProducts() {
    setLoading(true);
    try {
      const q = query(collection(db, 'products'), orderBy('category', 'asc'));
      const querySnapshot = await getDocs(q);
      const docs = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setProducts(docs);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  const handleCostChange = (cost: number) => {
    setFormData(prev => ({
      ...prev,
      costPrice: cost,
      salePrice: cost * 2 // Automatic rule
    }));
  };

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editingProduct) {
        await updateDoc(doc(db, 'products', editingProduct.id), {
          ...formData,
          updatedAt: serverTimestamp()
        });
      } else {
        await addDoc(collection(db, 'products'), {
          ...formData,
          createdAt: serverTimestamp()
        });
      }
      setIsModalOpen(false);
      resetForm();
      fetchProducts();
    } catch (e) {
      console.error(e);
    }
  }

  function resetForm() {
    setFormData({
      name: '',
      category: '',
      costPrice: 0,
      salePrice: 0,
      stock: 0,
      description: '',
      imageUrl: '',
      status: 'active',
      supplierId: ''
    });
    setEditingProduct(null);
  }

  async function handleDelete(id: string) {
    if (confirm('Excluir este produto?')) {
      await deleteDoc(doc(db, 'products', id));
      fetchProducts();
    }
  }

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white uppercase tracking-tighter">Produtos</h1>
          <p className="text-slate-400 font-medium">Gestão visual do seu estoque e portfólio.</p>
        </div>
        <button 
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-2xl flex items-center justify-center gap-2 font-bold transition-all shadow-lg shadow-blue-600/30 active:scale-95"
        >
          <Plus className="w-5 h-5" />
          Novo Produto
        </button>
      </div>

      <div className="relative group max-w-2xl">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-500 transition-colors w-5 h-5" />
        <input 
          type="text" 
          placeholder="Buscar produto por nome ou categoria..."
          className="w-full bg-slate-900 border border-slate-800 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all font-medium"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {loading ? (
          <div className="col-span-full py-20 text-center">
             <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto"></div>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="col-span-full py-20 text-center bg-slate-900/50 rounded-3xl border border-dashed border-slate-800">
             <Package size={48} className="mx-auto text-slate-800 mb-2"/>
             <p className="text-slate-500 font-medium">Nenhum produto encontrado.</p>
          </div>
        ) : filteredProducts.map(product => (
          <div key={product.id} className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden hover:border-blue-500/50 transition-all group flex flex-col h-full shadow-lg hover:shadow-2xl hover:shadow-blue-500/5">
            {/* Imagem do Produto */}
            <div className="relative aspect-video bg-slate-800 overflow-hidden">
               {product.imageUrl ? (
                 <img src={product.imageUrl} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt={product.name} />
               ) : (
                 <div className="w-full h-full flex items-center justify-center text-slate-700">
                    <Package size={48} />
                 </div>
               )}
               <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0">
                <button onClick={() => { setEditingProduct(product); setFormData(product); setIsModalOpen(true); }} className="p-2 bg-slate-900/80 backdrop-blur-md text-white hover:bg-blue-600 rounded-xl shadow-xl">
                  <Edit size={16} />
                </button>
                <button onClick={() => handleDelete(product.id)} className="p-2 bg-slate-900/80 backdrop-blur-md text-white hover:bg-red-600 rounded-xl shadow-xl">
                  <Trash2 size={16} />
                </button>
              </div>
              <div className="absolute top-3 left-3">
                 <span className="bg-blue-600 text-white text-[9px] font-black uppercase px-2 py-0.5 rounded shadow-lg">
                    {product.category}
                 </span>
              </div>
            </div>

            <div className="p-5 flex-1 flex flex-col">
              <h3 className="text-base font-bold text-white mb-1 group-hover:text-blue-400 transition-colors">{product.name}</h3>
              <p className="text-slate-500 text-xs line-clamp-2 mb-4 leading-relaxed">{product.description || 'Sem descrição.'}</p>

              <div className="mt-auto space-y-3">
                <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                  <div>
                    <span className="text-[9px] text-slate-500 uppercase block font-bold tracking-widest">Estoque</span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <div className={cn("w-1.5 h-1.5 rounded-full", product.stock > 5 ? "bg-green-500" : "bg-red-500")}></div>
                      <span className="text-xs font-bold text-slate-300">{product.stock} un</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] text-slate-500 uppercase block font-bold tracking-widest">Preço Sugerido</span>
                    <span className="text-lg font-black text-white">{formatCurrency(product.salePrice)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-xl rounded-2xl shadow-2xl animate-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-800/20">
              <h2 className="text-xl font-bold text-white uppercase tracking-tight">{editingProduct ? 'Editar Produto' : 'Novo Produto'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Upload de Imagem */}
                <div className="col-span-2">
                   <ImageUpload 
                     value={formData.imageUrl} 
                     onChange={(val) => setFormData({...formData, imageUrl: val})}
                     label="Visual do Produto"
                     description="A imagem aparecerá no catálogo e propostas."
                   />
                </div>

                <div className="col-span-2 space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Nome do Produto</label>
                  <input required type="text" className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Categoria</label>
                  <input required type="text" className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} placeholder="ex: Wi-Fi, Câmeras..." />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Estoque Atual</label>
                  <input required type="number" className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white" value={formData.stock} onChange={e => setFormData({...formData, stock: parseInt(e.target.value)})} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Custo de Compra (R$)</label>
                  <input required type="number" step="0.01" className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white" value={formData.costPrice} onChange={e => handleCostChange(parseFloat(e.target.value))} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider text-green-500">Preço de Venda (R$)</label>
                  <input required type="number" step="0.01" className="w-full bg-slate-800 border-green-900 focus:ring-green-600 rounded-lg px-4 py-2 text-white font-bold" value={formData.salePrice} onChange={e => setFormData({...formData, salePrice: parseFloat(e.target.value)})} />
                  <p className="text-[10px] text-slate-500 mt-1">Regra: Custo x 2 (editável)</p>
                </div>
                <div className="col-span-2 space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Descrição</label>
                  <textarea rows={2} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
                </div>
              </div>
                <div className="bg-blue-600/10 border border-blue-600/20 p-4 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-xs text-blue-400 block font-bold uppercase">Lucro Estimado</span>
                  <span className="text-xl font-bold text-white">{formatCurrency(formData.salePrice - formData.costPrice)}</span>
                </div>
                <div className="p-2 bg-blue-600/20 rounded-lg">
                  <TrendingUp className="w-6 h-6 text-blue-500" />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-2 text-slate-400 hover:text-white">Cancelar</button>
                <button type="submit" className="px-8 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-all shadow-lg shadow-blue-600/20 uppercase tracking-wider text-sm">
                  Salvar Produto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
