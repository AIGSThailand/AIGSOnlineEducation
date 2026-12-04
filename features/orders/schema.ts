import { z } from "zod";

export const orderCurrencySchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z]{3}$/, "Currency must be a 3-letter ISO code");

export const checkoutCurrencySchema = orderCurrencySchema.optional();
