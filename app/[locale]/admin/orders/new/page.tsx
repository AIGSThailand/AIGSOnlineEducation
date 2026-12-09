import Link from "next/link";
import { requireAdmin } from "@/features/courses/permissions";
import { listOfflineOrderFormOptions } from "@/features/orders/queries";
import { RecordOfflineOrderForm } from "@/components/orders/record-offline-order-form";

export default async function AdminNewOfflineOrderPage() {
  await requireAdmin();
  const { students, courses, bundles } = await listOfflineOrderFormOptions();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/admin/orders" className="text-sm text-slate-500 hover:text-brand-700">
          ← Orders
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Record offline payment
        </h1>
        <p className="text-sm text-slate-500">
          Reception / desk payments for online courses and bundles. Create a walk-in student here or
          pick an existing one. Stripe online checkout is unchanged.
        </p>
      </div>

      <RecordOfflineOrderForm students={students} courses={courses} bundles={bundles} />
    </div>
  );
}
