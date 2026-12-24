export interface StoreRow {
  id: string;
  name: string;
  email: string;
  address?: string;
  contactPhone?: string;
  status: string;
  statusReason?: string;
  frozen: boolean;
  walletBalance: number;
  totalTransactions: number;
  totalChangeIssued: number;
  createdAt: string;
}
