export const productStatuses = ["draft", "active", "sold"] as const;

export type ProductStatus = (typeof productStatuses)[number];

export interface Product {
  id: string;
  sku: string;
  name: string;
  /** Whole rupiah. */
  price: number;
  status: ProductStatus;
  createdAt: Date;
  createdBy: string;
  updatedAt: Date;
  updatedBy: string;
  deletedAt: Date | null;
  deletedBy: string | null;
}

export class SkuTakenError extends Error {
  constructor() {
    super("The sku is already taken");
  }
}

export class ProductNotFoundError extends Error {
  constructor() {
    super("Product not found");
  }
}

export class ProductNotDeletedError extends Error {
  constructor() {
    super("The product is not soft-deleted");
  }
}
