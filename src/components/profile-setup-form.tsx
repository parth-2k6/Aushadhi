
"use client";

import { useState } from "react";
import { useApp } from "@/hooks/use-app";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Textarea } from "@/components/ui/textarea";

export function ProfileSetupForm() {
  const { user, updateUserProfile } = useApp();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    const formData = new FormData(event.currentTarget);
    const name = formData.get('name') as string;
    const location = formData.get('location') as string; // For pharmacy
    const paymentDetails = formData.get('paymentDetails') as string; // For pharmacy

    if (!name.trim()) {
      setError("Please enter your full name or store name.");
      setIsLoading(false);
      return;
    }
    
    if (user?.role === 'pharmacy' && !location.trim()) {
        setError("Please enter your pharmacy's location.");
        setIsLoading(false);
        return;
    }

    try {
      await updateUserProfile({ 
          displayName: name, 
          location: user?.role === 'pharmacy' ? location : undefined,
          paymentDetails: user?.role === 'pharmacy' ? paymentDetails : undefined 
      });
      // Redirect to the dashboard, the provider will handle the correct one
      router.push(`/${user?.role}/dashboard`);
    } catch (err) {
      setError((err as Error).message || "An unknown error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md z-10">
      <form onSubmit={handleSubmit}>
        <CardHeader>
          <CardTitle className="text-2xl font-headline">Complete Your Profile</CardTitle>
          <CardDescription>
            Welcome! Let's get your account set up.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Update Failed</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" value={user?.email || ''} disabled />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="name">{user?.role === 'pharmacy' ? 'Pharmacy Name' : 'Full Name'}</Label>
            <Input name="name" id="name" type="text" placeholder={user?.role === 'pharmacy' ? 'e.g., City Pharmacy' : 'e.g., Ravi Kumar'} required autoFocus />
          </div>
          {user?.role === 'pharmacy' && (
            <>
                <div className="grid gap-2">
                <Label htmlFor="location">Location</Label>
                <Input name="location" id="location" type="text" placeholder="e.g., Amritsar, Punjab" required />
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="paymentDetails">Payment Details (Text)</Label>
                    <Textarea name="paymentDetails" id="paymentDetails" placeholder="e.g., UPI ID: mypharmacy@upi, or Phone: 9876543210" />
                    <p className="text-xs text-muted-foreground">Provide your UPI ID or other payment instructions for patients.</p>
                </div>
                <div className="grid gap-2">
                    <Label htmlFor="qrCode">UPI QR Code Image (Optional)</Label>
                    <Input name="qrCode" id="qrCode" type="file" accept="image/*" />
                     <p className="text-xs text-muted-foreground">Upload a screenshot of your payment QR code. This is simulated.</p>
                </div>
            </>
          )}
        </CardContent>
        <CardFooter>
          <Button className="w-full" type="submit" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save and Continue"
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
