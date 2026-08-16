import { InventoryManagement } from "@/components/dashboard/pharmacy/inventory-management";
import { OrderRequests } from "@/components/dashboard/pharmacy/order-requests";
import { StoreSettings } from "@/components/dashboard/pharmacy/store-settings";

export default function PharmacyDashboardPage() {
  return (
    <div className="container mx-auto py-8 px-4">
      <h1 className="text-3xl font-headline mb-8">Pharmacy Dashboard</h1>
      <div className="grid grid-cols-1 gap-8">
        <OrderRequests />
        <StoreSettings />
        <InventoryManagement />
      </div>
    </div>
  );
}
