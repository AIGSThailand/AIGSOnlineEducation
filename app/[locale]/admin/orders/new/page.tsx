import { getTranslations } from "next-intl/server";
import { requireOrdersStaff } from "@/lib/auth/staff";
import { listOfflineOrderFormOptions } from "@/features/orders/queries";
import { RecordOfflineOrderForm } from "@/components/orders/record-offline-order-form";
import { AdminPageHeader } from "@/components/admin/page-header";
import { Card, CardContent } from "@/components/ui/card";

export default async function AdminNewOfflineOrderPage() {
  await requireOrdersStaff();
  const t = await getTranslations("AdminOrders");
  const { students, courses, bundles } = await listOfflineOrderFormOptions();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <AdminPageHeader
        backHref="/admin/orders"
        backLabel={t("backToOrders")}
        title={t("newTitle")}
        description={t("newDescription")}
      />

      <Card className="bg-[var(--admin-surface)] p-0">
        <CardContent className="p-6">
          <RecordOfflineOrderForm students={students} courses={courses} bundles={bundles} />
        </CardContent>
      </Card>
    </div>
  );
}
