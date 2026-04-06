export interface Provider {
  id: number;
  name: string;
  slug: string;
  color: string;
  text_color: string;
  packages: Package[];
}

export interface Package {
  id: number;
  provider_id: number;
  size: string;
  price: number;
  duration: string;
  popular: boolean;
}

export interface Order {
  id: number;
  recipient_phone: string;
  amount: number;
  paystack_reference: string;
  paystack_status: string;
  status: 'pending' | 'approved' | 'delivered' | 'failed';
  admin_note: string | null;
  created_at: string;
  package: Package & { provider: Provider };
}

export interface User {
  id: number;
  phone: string;
  name: string;
  is_admin: boolean;
}

export interface AuthState {
  user: User | null;
  token: string | null;
}