export type LanguageCode = 'en' | 'ta' | 'hi' | 'te' | 'kn' | 'ml';

export type PortalRole = 'admin' | 'dealer' | 'retailer' | 'school' | 'college';

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  name: string;
  role: PortalRole;
  approvalStatus: 'pending' | 'approved' | 'rejected';
  isActive: boolean;
  mobile: string;
  businessName: string;
  businessType: string;
  gstin: string;
  hasGst: boolean;
  businessAddress: string;
  deliveryAddress: string;
  city: string;
  state: string;
  pincode: string;
  preferredLanguage: LanguageCode;
  createdAt: string;
}

export interface PlatformSettings {
  id: number;
  minOrderValue: number;
  freeDeliveryThreshold: number;
  deliveryChargeBelow: number;
  companyLegalName: string;
  companyGstin: string;
  companyAddress: string;
  companyPhone: string;
  companyEmail: string;
  upiId: string;
}

export interface ProductVariant {
  id: number;
  productId: number;
  variantSku: string;
  variantType: 'Size' | 'Colour' | string;
  sizeLabel: string;
  colorName: string;
  colorHex: string;
  wholesalePriceOverride: number | null;
  openingStock: number;
  stockIn: number;
  stockOut: number;
  reservedStock: number;
  currentStock: number;
  minStockAlert: number;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  subtitle: string;
  category: 'Footwear' | 'Cycles' | 'Accessories' | 'Spare Parts' | 'Bags' | 'Bag' | string;
  subCategory: string;
  brand: string;
  hsnCode: string;
  gstRate: number;
  wholesalePrice: number;
  mrp: number;
  minOrderQty: number;
  unit: string;
  visualType: string;
  primaryColor: string;
  tag: string;
  specsJson: string;
  isActive: boolean;
  variants: ProductVariant[];
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  variantId: number;
  productName: string;
  sku: string;
  hsnCode: string;
  variantLabel: string;
  quantity: number;
  unitPrice: number;
  gstRate: number;
  lineTotal: number;
}

export interface Order {
  id: number;
  orderNumber: string;
  invoiceNumber: string;
  userId: number;
  buyerRole: string;
  buyerBusinessName: string;
  buyerGstin: string;
  billingType: 'GST' | 'NON_GST';
  deliveryAddress: string;
  contactPhone: string;
  totalItems: number;
  totalQuantity: number;
  subTotal: number;
  cgstAmount: string;
  sgstAmount: string;
  deliveryCharge: number;
  grandTotal: number;
  cardAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  paymentReference: string;
  orderStatus: string;
  trackingNumber: string;
  dispatchVehicle: string;
  deliveryPerson: string;
  deliveryPersonPhone: string;
  dispatchDate: string;
  expectedDeliveryDate: string;
  deliveredAt: string | null;
  recipientVerified: boolean;
  discrepancyNote: string;
  notes: string;
  createdAt: string;
  items: OrderItem[];
}

export interface RegistrationRequest {
  id: number;
  applicationCode: string;
  userUid: string | null;
  accountType: string;
  businessName: string;
  ownerName: string;
  mobile: string;
  alternateMobile: string;
  email: string;
  businessType: string;
  gstin: string;
  businessAddress: string;
  deliveryAddress: string;
  city: string;
  state: string;
  pincode: string;
  gstDocUploaded: boolean;
  businessProofUploaded: boolean;
  ownerIdUploaded: boolean;
  shopPhotoUploaded: boolean;
  status: 'pending' | 'approved' | 'rejected';
  adminRemarks: string;
  reviewedAt: string | null;
  createdAt: string;
}

export interface ReturnRequest {
  id: number;
  returnNumber: string;
  orderId: number;
  orderNumber: string;
  userId: number;
  customerName: string;
  customerRole: string;
  productName: string;
  variantLabel: string;
  quantity: number;
  claimAmount: number;
  issueType: string;
  reason: string;
  evidenceSummary: string;
  status: string;
  adminResolutionNote: string;
  createdAt: string;
}

export interface StoreCard {
  id: number;
  userId: number;
  cardNumber: string;
  balance: number;
  applicationStatus: string;
  shipmentStatus: string;
  deliveryAddress: string;
  trackingNumber: string;
  appliedAt: string;
  expectedDeliveryAt: string;
  deliveredAt: string | null;
  updatedAt: string;
}

export interface WalletTransaction {
  id: number;
  cardId: number;
  userId: number;
  type: string;
  amount: number;
  status: string;
  referenceCode: string;
  paymentReference: string;
  remarks: string;
  createdAt: string;
  processedAt: string | null;
  processedBy: string;
}

export interface StockMovement {
  id: number;
  movementType: string;
  referenceNo: string;
  productId: number;
  variantId: number;
  productName: string;
  variantLabel: string;
  quantityDelta: number;
  remarks: string;
  performedBy: string;
  createdAt: string;
}

export interface PartnerInventoryItem {
  id: number;
  userId: number;
  productId: number;
  variantId: number;
  productName: string;
  category: string;
  sku: string;
  variantLabel: string;
  receivedQty: number;
  lastOrderNumber: string;
  updatedAt: string;
}

export interface WhatsappTemplate {
  id: number;
  templateCode: string;
  templateName: string;
  triggerEvent: string;
  messageType: string;
  bodyPreview: string;
  isActive: boolean;
}

export interface NotificationLog {
  id: number;
  recipientName: string;
  recipientPhone: string;
  triggerEvent: string;
  referenceCode: string;
  messageBody: string;
  channel: string;
  deliveryStatus: string;
  createdAt: string;
}

export interface CartItem {
  productId: number;
  variantId: number;
  sku: string;
  productName: string;
  category: string;
  visualType: string;
  variantLabel: string;
  colorHex: string;
  unitPrice: number;
  gstRate: number;
  hsnCode: string;
  unit: string;
  maxStock: number;
  quantity: number;
}

export interface WorkspaceBootstrap {
  currentUser: UserProfile;
  settings: PlatformSettings;
  products: Product[];
  orders: Order[];
  partners: UserProfile[];
  registrations: RegistrationRequest[];
  returns: ReturnRequest[];
  stockMovements: StockMovement[];
  myPartnerStock: PartnerInventoryItem[];
  allPartnerStock: PartnerInventoryItem[];
  whatsappTemplates: WhatsappTemplate[];
  notificationLogs: NotificationLog[];
  storeCard: StoreCard | null;
  storeCards: StoreCard[];
  walletTransactions: WalletTransaction[];
}
