/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type PropertyType = 'Office' | 'Retail' | 'Multi-Family' | 'Industrial' | 'Mixed-Use';
export type DealStatus = 'Closed' | 'Active Marketing';

export interface Transaction {
  id: string;
  address: string;
  submarket: string;
  city: string;
  state: string;
  zipCode: string;
  propertyType: PropertyType;
  propertyValue: number; // in USD
  noi: number; // Net Operating Income in USD
  capRate: number; // e.g., 0.052 for 5.2%
  squareFeet: number;
  dealStatus: DealStatus;
  transactionDate: string; // e.g., '2026-03-12' or 'Active'
  buyer: string;
  seller: string;
  owner: string; // Landlord name
  ownerContactEmail: string;
  ownerContactPhone: string;
  latitude: number;
  longitude: number;
  description: string;
}

export interface FinancialFilters {
  propertyType: PropertyType | 'All';
  dealStatus: DealStatus | 'All';
  minCapRate: number; // e.g., 0.03
  maxCapRate: number; // e.g., 0.10
  minPrice: number; // e.g., 5000000
  maxPrice: number; // e.g., 250000000
  minNoi: number; // e.g., 200000
  maxNoi: number; // e.g., 15000000
}

export interface CompsCriteria {
  targetAssetId: string;
  sizeTolerance: number; // e.g. 0.3 for +/- 30%
  capRateTolerance: number; // e.g. 0.01 for +/- 1%
}

export interface OutreachRequest {
  targetId: string;
  selectedCompIds: string[];
  tone?: 'professional' | 'consultative' | 'direct' | 'relationship-driven';
}

export interface OutreachResponse {
  emailSubject: string;
  emailBody: string;
  strategicRationale: string;
  marketConditions: string;
  selectedCompsUsed: Transaction[];
}
