import { z } from "zod";

export const resendStudentInviteSchema = z.object({
  userId: z.string().uuid(),
  reason: z.string().trim().min(3, "Enter a short reason.").max(500),
});

export const extendStudentEnrollmentSchema = z.object({
  enrollmentId: z.string().uuid(),
  studentId: z.string().uuid(),
  expiresAt: z.union([z.string().min(1), z.null()]),
  reason: z.string().trim().min(3, "Enter a short reason.").max(500),
});

export type ResendStudentInviteInput = z.infer<typeof resendStudentInviteSchema>;
export type ExtendStudentEnrollmentInput = z.infer<typeof extendStudentEnrollmentSchema>;
