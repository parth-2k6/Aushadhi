import { Appointments } from "@/components/dashboard/doctor/appointments";
import { CallNotification } from "@/components/dashboard/doctor/call-notification";
import { Availability } from "@/components/dashboard/doctor/availability";

export default function DoctorDashboardPage() {
  return (
    <>
      <div className="container mx-auto py-8 px-4">
        <h1 className="text-3xl font-headline mb-8">Doctor Dashboard</h1>
        <div className="grid grid-cols-1 gap-8">
          <Availability />
          <Appointments />
        </div>
      </div>
      {/* <CallNotification /> */}
    </>
  );
}
