export type ServiceType = 
  | 'Cash Withdrawal'
  | 'Cash Deposit'
  | 'Bank Transfer'
  | 'Bill Payment'
  | 'Top Up'
  | 'Other';

export type TransactionType = 'Income' | 'Expense';

export type WalletType = 'Cash' | 'Digital';

export interface Transaction {
  id: string;
  date: string;
  amount: number;
  type: TransactionType;
  service: ServiceType;
  wallet: WalletType;
  description: string;
}

export interface BalanceState {
  cash: number;
  digital: number;
}