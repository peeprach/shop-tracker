export type Currency = {
  id: number;
  code: string;
  name: string;
  symbol: string;
  isBase: boolean;
};

export type Category = {
  id: number;
  name: string;
  type: string;
};

export type Product = {
  id: number;
  name: string;
  sku: string | null;
  categoryId: number;
  costPerUnit: number;
  listingPrice: number;
  quantityOnHand: number;
  lowStockAlert: number;
  subType: string | null;
  notes: string | null;
  category: Category;
};

export type ImportBatchItem = {
  id: number;
  importBatchId: number;
  productId: number;
  quantity: number;
  itemPriceTHB: number;
  costPerUnitTHB: number;
  product: Product;
};

export type ImportBatch = {
  id: number;
  date: string;
  supplier: string | null;
  description: string | null;
  totalItemCostTHB: number;
  intlShippingTHB: number;
  customsTaxTHB: number;
  domesticShippingTHB: number;
  totalLandedCostTHB: number;
  splitMethod: string;
  notes: string | null;
  createdAt: string;
  items: ImportBatchItem[];
};

export type Transaction = {
  id: number;
  date: string;
  type: string;
  categoryId: number;
  productId: number | null;
  description: string;
  channel: string;
  originalAmount: number;
  currencyCode: string;
  exchangeRate: number;
  rateIsManual: boolean;
  amountTHB: number;
  shopeeCommission: number | null;
  shopeeCommissionAmt: number | null;
  shopeeTxnFee: number | null;
  shopeeOtherFees: number | null;
  netAmountTHB: number | null;
  outboundShippingTHB: number | null;
  shippingPaidBy: string | null;
  notes: string | null;
  isTemplate: boolean;
  templateName: string | null;
  category: Category;
  currency: Currency;
  product: Product | null;
};

export type Settings = {
  id: number;
  shopeeCommissionPct: number;
  shopeeTxnFeePct: number;
  shopeeOtherFeesPct: number;
  defaultCurrencyCode: string;
  defaultChannel: string;
};
