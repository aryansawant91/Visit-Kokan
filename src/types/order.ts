export type OrderStatus = 
  | "pending" 
  |"pending_verification"
  | "confirmed" 
  | "out_for_delivery" 
  | "delivered" 
  | "cancelled";

export type OrderType = "product" | "trek";

export interface ProductOrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  unit: string;
  image?: string;
}

export interface TrekPerson {
  name: string;
  age: number;
  gender: "male" | "female" | "other";
  foodPreference: "veg" | "non-veg" ;
  medicalConditions?: string;
}

export interface TrekConsentClauseSnapshot {
  num: string;
  title: string;
  badge: string;
  body: string;
}

export interface TrekConsent {
  accepted: boolean;
  acceptedAt: string;
  acceptedBy?: string;
  termsVersion?: string;
  checkboxLabel?: string;
  clauses?: TrekConsentClauseSnapshot[];
  acknowledgementLabels?: string[];
  riskWaiver?: boolean;
  medicalFitness?: boolean;
  cancellationPolicy?: boolean;
  safetyGuidelines?: boolean;
}

export interface DeliveryAddress {
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
}

export interface Order {
  id: string;
  orderType: OrderType;
  userId: string;
  userEmail: string;
  userName: string;

  // Product order fields
  items?: ProductOrderItem[];
  deliveryAddress?: DeliveryAddress;

  // Trek order fields
  trekId?: string;
  trekName?: string;
  trekDate?: string;
  batchId?: string;
  batchName?: string;
  batchStatus?: "live" | "closed" | string;
  pickupLocation?: string;
  userPhone?: string;
  emergencyPhone?: string;
  persons?: TrekPerson[];
  consent?: TrekConsent;
  trekSlug?: string;
  whatsappGroupLink?: string | null;

  paymentType?: "full" | "advance" | "offline";
  advancePaid?: number;
  remainingCash?: number;
  cashCollected?: boolean;
  couponCode?: string | null;
  couponDiscount?: number;
  discount?: number;
  offlineVerified?: boolean;
  boarded?: boolean;
  boardedAt?: string;
  totalAmount: number;
  status: OrderStatus;

  // Payment
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  paymentVerified: boolean;

  createdAt: string;
  updatedAt: string;
}