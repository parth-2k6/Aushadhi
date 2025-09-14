
"use client"

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { HealthRecords } from "@/components/dashboard/patient/health-records";
import { MedicineAvailability } from "@/components/dashboard/patient/medicine-availability";
import { MyOrders } from "@/components/dashboard/patient/my-orders";
import { SymptomChecker } from "@/components/symptom-checker/symptom-checker";
import { MyAppointments } from "@/components/dashboard/patient/my-appointments";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown } from "lucide-react";
import { useApp } from "@/hooks/use-app";

const TABS = [
  { value: "symptom-checker", label: "Symptom Checker" },
  { value: "appointments", label: "My Appointments" },
  { value: "medicines", label: "Order Medicines" },
  { value: "orders", label: "My Orders" },
  { value: "records", label: "Health Records" },
];

export default function PatientDashboardPage() {
  const [activeTab, setActiveTab] = useState("symptom-checker");
  const { t } = useApp();

  const handleTabChange = (value: string) => {
    setActiveTab(value);
  };
  
  const activeTabLabel = TABS.find(tab => tab.value === activeTab)?.label || "Select Tab";

  return (
    <div className="container mx-auto py-8 px-4">
      <h1 className="text-3xl font-headline mb-8">{t('dashboards.patient')}</h1>
      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        {/* Dropdown for mobile */}
        <div className="sm:hidden mb-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="w-full justify-between">
                {activeTabLabel}
                <ChevronDown className="ml-2 h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-[--radix-dropdown-menu-trigger-width]">
              <DropdownMenuRadioGroup value={activeTab} onValueChange={handleTabChange}>
                {TABS.map((tab) => (
                  <DropdownMenuRadioItem key={tab.value} value={tab.value}>
                    {tab.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Tabs for larger screens */}
        <div className="hidden sm:block">
          <TabsList className="grid w-full grid-cols-5">
            {TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value="symptom-checker">
          <SymptomChecker />
        </TabsContent>
        <TabsContent value="appointments">
          <div className="grid grid-cols-1 gap-8 mt-6">
            <div className="lg:col-span-3">
              <MyAppointments />
            </div>
          </div>
        </TabsContent>
        <TabsContent value="medicines">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-6">
            <div className="lg:col-span-3">
              <MedicineAvailability />
            </div>
          </div>
        </TabsContent>
        <TabsContent value="orders">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-6">
            <div className="lg:col-span-3">
              <MyOrders />
            </div>
          </div>
        </TabsContent>
        <TabsContent value="records">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-6">
            <div className="lg:col-span-3">
              <HealthRecords />
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
