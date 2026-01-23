export type Currency = "₫" | "$" | "AU$" | "€" | "¥" | "k";

export interface Transaction {
  id: number;
  name: string;
  amount: number;
  image: string | null;
}

export interface TransferStep {
  from: string;
  to: string;
  amount: number;
}

export interface SnapshotData {
  transactions: Transaction[];
  groupName: string;
  currency: string;
}

export interface Snapshot {
  id: number;
  label: string;
  data: SnapshotData;
}

const CURRENCIES = [
  { value: "₫", label: "VND" },
  { value: "$", label: "USD" },
  { value: "AU$", label: "AUD" },
  { value: "€", label: "EUR" },
  { value: "¥", label: "JPY" },
  { value: "k", label: "k" },
];
