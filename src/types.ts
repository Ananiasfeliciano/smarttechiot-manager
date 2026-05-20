export enum ClientType {
  RESIDENTIAL = 'residential',
  COMMERCIAL = 'commercial',
  ENTERPRISE = 'enterprise'
}

export enum ClientStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  PROSPECT = 'prospect'
}

export interface Client {
  id: string;
  name: string;
  document: string;
  phone: string;
  email: string;
  address: string;
  type: ClientType;
  notes: string;
  status: ClientStatus;
  logoUrl?: string;
  createdAt: any;
}

export interface Supplier {
  id: string;
  name: string;
  document: string;
  contact: string;
  phone: string;
  email: string;
  website: string;
  productType: string;
  notes: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  supplierId: string;
  costPrice: number;
  salePrice: number;
  stock: number;
  description: string;
  imageUrl?: string;
  status: 'active' | 'inactive';
}

export interface Service {
  id: string;
  name: string;
  category: string;
  description: string;
  imageUrl?: string;
  minPrice: number;
  maxPrice: number;
  estimatedTime: string;
}

export interface Kit {
  id: string;
  name: string;
  items: string[];
  costPrice: number;
  salePrice: number;
  description: string;
  category: string;
  imageUrl?: string;
}

export enum QuoteStatus {
  DRAFT = 'draft',
  SENT = 'sent',
  APPROVED = 'approved',
  REJECTED = 'rejected'
}

export interface Quote {
  id: string;
  clientId: string;
  items: any[];
  discount: number;
  totalValue: number;
  totalCost: number;
  status: QuoteStatus;
  validUntil: string;
  notes: string;
  createdAt: any;
}

export enum OSStatus {
  SCHEDULED = 'scheduled',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

export interface ServiceOrder {
  id: string;
  clientId: string;
  date: any;
  technician: string;
  type: string;
  itemsUsed: any[];
  problemDescription: string;
  solutionApplied: string;
  value: number;
  cost: number;
  paymentMethod: string;
  status: OSStatus;
}

export enum InvoiceStatus {
  DRAFT = 'draft',
  ISSUED = 'issued',
  CANCELLED = 'cancelled',
  REJECTED = 'rejected'
}

export interface Invoice {
  id: string;
  clientId: string;
  type: 'NF-e' | 'NFS-e' | 'NFC-e';
  items: any[];
  totalValue: number;
  taxes: number;
  status: InvoiceStatus;
  issueDate: any;
  number: string;
  relatedObjectId: string;
}

export enum AppointmentStatus {
  SCHEDULED = 'scheduled',
  CONFIRMED = 'confirmed',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

export interface Appointment {
  id: string;
  clientId: string;
  serviceId?: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  status: AppointmentStatus;
  notes: string;
  estimatedValue?: number;
  createdAt: any;
}
