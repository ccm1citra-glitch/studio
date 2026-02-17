export type CashAccountType = 'cash' | 'bank' | 'ewallet' | 'ppob' | 'merchant';

export interface CashAccount {
  id: string;
  agentAccountId: string;
  name: string;
  type: CashAccountType;
  balance: number;
  mdrRate?: number; // e.g., 0.007 for 0.7%
  settlementTargetId?: string; // ID of another CashAccount (usually 'bank')
}

export type TransactionType = 'Income' | 'Expense' | 'Transfer';

export interface Transaction {
  id: string;
  agentAccountId: string;
  date: string;
  amount: number;
  fee: number;
  netAmount: number;
  type: TransactionType;
  serviceType: string;
  fromAccountId?: string;
  toAccountId?: string;
  description: string;
  recordedBy: string;
}

export interface AgentAccount {
  id: string;
  name: string;
  totalBalance: number;
}

export interface TransferAutomationRule {
  id: string;
  agentAccountId: string;
  sourceAccountId: string;
  targetService: string;
}

export interface AutomationConfig {
  isActive: boolean;
}

export type FeeServiceType = 'transfer-bank' | 'tarik-tunai' | 'tarik-tunai-kjp';

export interface FeeRangeRule {
  id: string;
  agentAccountId: string;
  serviceType: FeeServiceType;
  min: number;
  max: number;
  fee: number;
}
