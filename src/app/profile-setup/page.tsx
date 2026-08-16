import { ProfileSetupForm } from "@/components/profile-setup-form";

export default function ProfileSetupPage() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center p-4 bg-secondary/50">
        <ProfileSetupForm />
    </div>
  );
}
