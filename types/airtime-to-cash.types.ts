export type AirtimeNetwork = "mtn" | "airtel" | "glo" | "9mobile";
export type AirtimeToCashStatus =
  | "pending_airtime"
  | "airtime_received"
  | "payout_processing"
  | "settled"
  | "rejected";
export interface AirtimeToCashConfig {
  id: string;
  network: AirtimeNetwork;
  displayName: string;
  destinationPhone: string;
  payoutPercent: number;
  minimumAmount: number;
  maximumAmount: number;
  isActive: boolean;
}
export interface AirtimeToCashQuote {
  id: string;
  network: AirtimeNetwork;
  displayName: string;
  destinationPhone: string;
  payoutPercent: number;
  airtimeAmount: number;
  payoutAmount: number;
  expiresAt: string;
}
export interface AirtimeToCashRequest {
  id: string;
  reference: string;
  network: AirtimeNetwork;
  displayName: string;
  destinationPhone: string;
  airtimeAmount: number;
  payoutAmount: number;
  bankName: string;
  accountName: string;
  accountNumber: string;
  status: AirtimeToCashStatus;
  rejectionReason?: string | null;
  payoutReference?: string | null;
  createdAt: string;
  events?: Array<{
    fromStatus: AirtimeToCashStatus | null;
    toStatus: AirtimeToCashStatus;
    actorType: "user" | "admin";
    createdAt: string;
  }>;
}
