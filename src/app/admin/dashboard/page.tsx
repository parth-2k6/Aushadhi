import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { DollarSign, Users, Stethoscope, Activity } from "lucide-react";
import { MetricsChart } from "@/components/dashboard/admin/metrics-chart";
import { UserManagement } from "@/components/dashboard/admin/user-management";
import { DoctorManagement } from "@/components/dashboard/admin/doctor-management";
import { collection, getDocs, query, where, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";

async function getDashboardData() {
  try {
    const [usersSnapshot, doctorsSnapshot, appointmentsSnapshot, ordersSnapshot] = await Promise.all([
      getDocs(collection(db, "users")),
      getDocs(collection(db, "doctors")),
      getDocs(collection(db, "appointments")),
      getDocs(collection(db, "orders")),
    ]);

    // Calculate Total Revenue from completed orders
    const totalRevenue = ordersSnapshot.docs
      .filter(doc => doc.data().status === 'completed')
      .reduce((sum, doc) => sum + (doc.data().totalPrice || 0), 0);

    // Calculate Total Users (excluding doctors)
    const totalUsers = usersSnapshot.docs.filter(doc => doc.data().role !== 'doctor').length;
    
    // Calculate Active Doctors
    const activeDoctors = doctorsSnapshot.docs.filter(doc => doc.data().status === 'Verified').length;

    // Calculate Consultations
    const consultations = appointmentsSnapshot.docs.filter(doc => doc.data().status === 'Completed').length;
    
    // Prepare data for metrics chart
    const monthlyData: { [key: string]: { users: number, consultations: number } } = {};
    const monthLabels = Array.from({ length: 6 }, (_, i) => {
        const d = new Date();
        d.setMonth(d.getMonth() - i);
        return d.toLocaleString('default', { month: 'long' });
    }).reverse();

    monthLabels.forEach(month => {
        monthlyData[month] = { users: 0, consultations: 0 };
    });

    usersSnapshot.forEach(doc => {
      const userData = doc.data();
      if (userData.createdAt && userData.createdAt instanceof Timestamp) {
        const month = userData.createdAt.toDate().toLocaleString('default', { month: 'long' });
        if (monthlyData[month]) {
          monthlyData[month].users++;
        }
      }
    });

    appointmentsSnapshot.forEach(doc => {
      const apptData = doc.data();
      if (apptData.status === 'Completed' && apptData.createdAt && apptData.createdAt instanceof Timestamp) {
        const month = apptData.createdAt.toDate().toLocaleString('default', { month: 'long' });
        if (monthlyData[month]) {
          monthlyData[month].consultations++;
        }
      }
    });

    const chartData = monthLabels.map(month => ({
      month: month.slice(0, 3),
      users: monthlyData[month].users,
      consultations: monthlyData[month].consultations,
    }));


    return { totalRevenue, totalUsers, activeDoctors, consultations, chartData };
  } catch (error) {
    console.error("Error fetching dashboard data:", error);
    return { totalRevenue: 0, totalUsers: 0, activeDoctors: 0, consultations: 0, chartData: [] };
  }
}


export default async function AdminDashboardPage() {
  const { totalRevenue, totalUsers, activeDoctors, consultations, chartData } = await getDashboardData();

  return (
    <div className="container mx-auto py-8 px-4">
      <h1 className="text-3xl font-headline mb-8">Admin Dashboard</h1>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₹{totalRevenue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">From completed orders</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalUsers}</div>
            <p className="text-xs text-muted-foreground">Patients, Admins, etc.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Doctors</CardTitle>
            <Stethoscope className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeDoctors}</div>
            <p className="text-xs text-muted-foreground">Verified and active</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Consultations</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{consultations}</div>
            <p className="text-xs text-muted-foreground">Completed appointments</p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-8">
        <Card>
            <CardHeader>
                <CardTitle className="font-headline">Platform Usage (Last 6 Months)</CardTitle>
            </CardHeader>
            <CardContent>
                <MetricsChart data={chartData} />
            </CardContent>
        </Card>
        <UserManagement />
        <DoctorManagement />
      </div>
    </div>
  );
}
