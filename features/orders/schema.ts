import { z } from "zod";
import { OFFLINE_PAYMENT_CHANNELS } from "@/features/orders/types";

export const orderCurrencySchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z]{3}$/, "Currency must be a 3-letter ISO code");

export const checkoutCurrencySchema = orderCurrencySchema.optional();

const offlineOrderItemSchema = {
  itemKind: z.enum(["course", "bundle"]),
  courseId: z.string().uuid().optional().nullable(),
  groupId: z.string().uuid().optional().nullable(),
  currency: orderCurrencySchema,
  /** Major units as typed by staff (e.g. 1500.00). Converted to minor units in the action. */
  amountMajor: z.coerce.number().positive("Amount must be greater than zero"),
  paymentChannel: z.enum(OFFLINE_PAYMENT_CHANNELS),
  paymentReference: z.string().trim().max(200).optional().nullable(),
};

function refineItemSelection(
  value: { itemKind: "course" | "bundle"; courseId?: string | null; groupId?: string | null },
  ctx: z.RefinementCtx
) {
  if (value.itemKind === "course" && !value.courseId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Select a course",
      path: ["courseId"],
    });
  }
  if (value.itemKind === "bundle" && !value.groupId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Select a bundle",
      path: ["groupId"],
    });
  }
}

export const createOfflineOrderSchema = z
  .object({
    studentMode: z.enum(["existing", "new"]).default("existing"),
    userId: z.string().uuid("Select a student").optional().nullable(),
    newStudentEmail: z.string().trim().email("Enter a valid email.").optional().nullable(),
    newStudentFirstName: z.string().trim().max(100).optional().nullable(),
    newStudentLastName: z.string().trim().max(100).optional().nullable(),
    ...offlineOrderItemSchema,
  })
  .superRefine((value, ctx) => {
    refineItemSelection(value, ctx);
    if (value.studentMode === "existing" && !value.userId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Select a student",
        path: ["userId"],
      });
    }
    if (value.studentMode === "new" && !value.newStudentEmail) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter the student email",
        path: ["newStudentEmail"],
      });
    }
  });

export type CreateOfflineOrderInput = z.infer<typeof createOfflineOrderSchema>;
