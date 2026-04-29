import { collection, addDoc, getDocs, query, limit } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export async function seedInitialData() {
  const productsRef = collection(db, 'products');
  try {
    const productsSnap = await getDocs(query(productsRef, limit(1)));

    if (productsSnap.empty) {
      console.log('Seeding initial data...');
      
      // Suppliers
      const suppliers = [
        { name: 'Mazer Distribuidora', productType: 'Informática/Redes' },
        { name: 'Pauta Distribuidora', productType: 'Informática/Redes' },
        { name: 'Fujioka Distribuidor', productType: 'Eletrônicos/Redes' },
        { 
          name: 'NeoAvant', 
          productType: 'Loja Online/Atendimento', 
          website: 'neoavant.com.br',
          phone: '(11) 91752-5589',
          email: 'faleconosco@neoavant.com.br',
          notes: 'WhatsApp: (11) 91752-5589, Telefone: (11) 3355-2220. Atendimento: Segunda a Quinta (08h às 18h), Sexta (08h às 17h).'
        },
      ];
      
      const supplierIds: string[] = [];
      for (const s of suppliers) {
        const docRef = await addDoc(collection(db, 'suppliers'), s);
        supplierIds.push(docRef.id);
      }

      // Products (Wi-Fi, Câmeras, Automação)
      const products = [
        { 
          name: 'Roteador TP-Link AX23', 
          category: 'Wi-Fi', 
          costPrice: 250, 
          salePrice: 500, 
          stock: 10, 
          status: 'active', 
          supplierId: supplierIds[0],
          description: 'Roteador Wi-Fi 6 AX1800 Dual Band.',
          imageUrl: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&q=80&w=800'
        },
        { 
          name: 'AP Omada EAP225', 
          category: 'Wi-Fi', 
          costPrice: 300, 
          salePrice: 650, 
          stock: 5, 
          status: 'active', 
          supplierId: supplierIds[0],
          description: 'Access Point AC1350 Gigabit.',
          imageUrl: 'https://images.unsplash.com/photo-1620286338679-663806201e51?auto=format&fit=crop&q=80&w=800'
        },
        { 
          name: 'AP UniFi U6', 
          category: 'Wi-Fi', 
          costPrice: 1000, 
          salePrice: 1800, 
          stock: 3, 
          status: 'active', 
          supplierId: supplierIds[1],
          description: 'Access Point Wi-Fi 6 Ubiquiti.',
          imageUrl: 'https://images.unsplash.com/photo-1620286337222-19e918bc2773?auto=format&fit=crop&q=80&w=800'
        },
        { 
          name: 'Kit 2 Câmeras Wi-Fi', 
          category: 'Segurança', 
          costPrice: 350, 
          salePrice: 750, 
          stock: 10, 
          status: 'active', 
          supplierId: supplierIds[2],
          description: 'Kit de monitoramento com 2 câmeras Full HD.',
          imageUrl: 'https://images.unsplash.com/photo-1557862954-22d28404b0c6?auto=format&fit=crop&q=80&w=800'
        },
        { 
          name: 'Sonoff Mini R2', 
          category: 'Automação', 
          costPrice: 45, 
          salePrice: 95, 
          stock: 40, 
          status: 'active', 
          supplierId: supplierIds[2],
          description: 'Módulo de interruptor inteligente Wi-Fi.',
          imageUrl: 'https://images.unsplash.com/photo-1558002038-10379031764b?auto=format&fit=crop&q=80&w=800'
        },
        { 
          name: 'Interruptor Touch 3 Teclas', 
          category: 'Automação', 
          costPrice: 110, 
          salePrice: 260, 
          stock: 25, 
          status: 'active', 
          supplierId: supplierIds[2],
          description: 'Interruptor touch de luxo Wi-Fi.',
          imageUrl: 'https://images.unsplash.com/photo-1549401053-ec453d719543?auto=format&fit=crop&q=80&w=800'
        },
      ];

      for (const p of products) {
        await addDoc(collection(db, 'products'), p);
      }

      // Services
      const services = [
        { 
          name: 'Instalação de Redes Mesh', 
          category: 'Wi-Fi', 
          minPrice: 350, 
          maxPrice: 800, 
          estimatedTime: '3h',
          description: 'Implementação de rede mesh para cobertura total.',
          imageUrl: 'https://images.unsplash.com/photo-1551703599-6b3e8379aa8b?auto=format&fit=crop&q=80&w=800'
        },
        { 
          name: 'Setup Casa Inteligente', 
          category: 'Automação', 
          minPrice: 600, 
          maxPrice: 2000, 
          estimatedTime: '5h',
          description: 'Configuração completa de dispositivos de automação.',
          imageUrl: 'https://images.unsplash.com/photo-1585232004423-244e0e6904e3?auto=format&fit=crop&q=80&w=800'
        },
      ];

      for (const s of services) {
        await addDoc(collection(db, 'services'), s);
      }

      // Kits
      const kits = [
        { 
          name: 'KIT Residencial 🔹 Básico', 
          costPrice: 250, 
          salePrice: 600, 
          category: 'Wi-Fi', 
          description: 'Solução ideal para residências que buscam internet rápida e estável para toda a casa. Incluso: Cobertura Wi-Fi ampliada, Configuração completa, Segurança avançada e Suporte especializado.',
          imageUrl: '',
          items: [
            'Roteador TP-Link Archer AX23 / AX53',
            'Configuração e Otimização Profissional',
            'Segurança de Rede Ativada',
            'Suporte Técnico Especializado'
          ]
        },
        { 
          name: 'KIT Wi-Fi Premium Profissional', 
          costPrice: 425, 
          salePrice: 1000, 
          category: 'Wi-Fi', 
          description: 'Alta performance e estabilidade empresarial. Hardware: TP-Link Omada ER605. Ideal para home office e automação robusta.',
          imageUrl: 'https://images.unsplash.com/photo-1563968743333-24cf3f412440?auto=format&fit=crop&q=80&w=800'
        },
        { 
          name: 'KIT Casa Inteligente', 
          costPrice: 800, 
          salePrice: 1900, 
          category: 'Automação', 
          description: 'Iluminação, tomadas e sensores controlados por voz.',
          imageUrl: 'https://images.unsplash.com/photo-1558002038-10379031764b?auto=format&fit=crop&q=80&w=800'
        },
      ];

      for (const k of kits) {
        await addDoc(collection(db, 'kits'), k);
      }

      // Clients
      const clients = [
        { name: 'João Silva', phone: '(11) 98888-7777', email: 'joao@email.com', address: 'Rua das Flores, 123 - São Paulo/SP', type: 'residential', status: 'active', createdAt: new Date().toISOString() },
        { name: 'Maria Santos', phone: '(11) 97777-6666', email: 'maria@email.com', address: 'Av. Paulista, 1000 - São Paulo/SP', type: 'residential', status: 'active', createdAt: new Date().toISOString() },
        { name: 'Tech Solutions ME', phone: '(11) 3333-2222', email: 'contato@techsol.com', address: 'Rua Business, 50 - São Paulo/SP', type: 'commercial', status: 'active', createdAt: new Date().toISOString() }
      ];

      const clientIds: string[] = [];
      for (const c of clients) {
        const docRef = await addDoc(collection(db, 'clients'), c);
        clientIds.push(docRef.id);
      }

      // Appointments
      const today = new Date();
      const appointments = [
        { 
          clientId: clientIds[0], 
          title: 'Instalação Wi-Fi 6 - João Silva',
          date: today.toISOString().split('T')[0],
          startTime: '10:00',
          endTime: '12:00',
          status: 'scheduled',
          notes: 'Cliente solicitou configuração de rede mesh.',
          createdAt: new Date().toISOString()
        },
        { 
          clientId: clientIds[1], 
          title: 'Manutenção Mensal - Maria Santos',
          date: today.toISOString().split('T')[0],
          startTime: '14:30',
          endTime: '15:30',
          status: 'confirmed',
          notes: 'Verificar conexão das câmeras.',
          createdAt: new Date().toISOString()
        }
      ];

      for (const a of appointments) {
        await addDoc(collection(db, 'appointments'), a);
      }

      console.log('Seed completed.');
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed');
  }
}
