
import { UserDetails } from "@/components/dashboard/admin/user-details";

export default function AdminUserDetailsPage({ params }: { params: { id: string } }) {

  return (
    <div className="container mx-auto py-8 px-4">
      <h1 className="text-3xl font-headline mb-8">User Profile & Data</h1>
      <UserDetails userId={params.id} />
    </div>
  );
}
