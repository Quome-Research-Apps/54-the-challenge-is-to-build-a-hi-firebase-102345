export interface Transaction {
  id: string;
  date: Date;
  description: string;
  amount: number;
  category: string;
  type: 'income' | 'expense';
}

export type Category = {
  name: string;
  count: number;
  total: number;
}
