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

// PostgreSQL cannot store a NUL character in text.
export const productText = /^[^\0]+$/;
/** The unique index cannot hold a value of a few thousand bytes. */
export const skuMaxLength = 255;
export const minPrice = 0;

export class InvalidProductError extends Error {}

/** Throws `InvalidProductError` when one of the given fields breaks a rule. */
export function checkProduct({
  sku,
  name,
  price,
}: Partial<Pick<Product, "sku" | "name" | "price">>): void {
  if (
    sku !== undefined &&
    (!productText.test(sku) || sku.length > skuMaxLength)
  )
    throw new InvalidProductError(
      `The sku must have 1 to ${skuMaxLength} characters, without NUL`,
    );
  if (name !== undefined && !productText.test(name))
    throw new InvalidProductError("The name must not be empty or contain NUL");
  if (
    price !== undefined &&
    !(Number.isSafeInteger(price) && price >= minPrice)
  )
    throw new InvalidProductError(
      `The price must be a whole number of at least ${minPrice}`,
    );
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
