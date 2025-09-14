
"use client";

import { useState, useEffect } from "react";
import { useApp } from "@/hooks/use-app";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Store, Upload } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import Image from 'next/image';


export function StoreSettings() {
  const { user, updateUserProfile } = useApp();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [paymentDetails, setPaymentDetails] = useState("");
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchPharmacyData = async () => {
        setIsFetching(true);
        const pharmacyRef = doc(db, "pharmacies", user.id);
        const docSnap = await getDoc(pharmacyRef);
        if (docSnap.exists()) {
            const data = docSnap.data();
            setName(data.name || user.name || "");
            setLocation(data.location || "");
            setPaymentDetails(data.paymentDetails || "");
            setQrCodeUrl(data.qrCodeUrl || "");
        } else {
            setName(user.name || "");
        }
        setIsFetching(false);
    }
    fetchPharmacyData();
  }, [user]);
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    if (!name.trim() || !location.trim()) {
        toast({ title: "Missing Information", description: "Please provide a store name and location.", variant: "destructive" });
        setIsLoading(false);
        return;
    }

    try {
      await updateUserProfile({ 
          displayName: name, 
          location,
          paymentDetails,
          qrCodeUrl // This is a simplified approach. Real implementation would require file upload to storage.
      });
      toast({ title: "Settings Saved", description: "Your store details have been updated." });
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to save settings.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleQrUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    // In a real app, this would involve uploading the file to a storage service (like Firebase Storage)
    // and getting back a URL. For this demo, we'll just use a placeholder.
    if (e.target.files && e.target.files[0]) {
        toast({ title: "QR Code 'Uploaded'", description: "Using a placeholder image for demonstration purposes."});
        setQrCodeUrl("https://picsum.photos/seed/qrcode/200");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline flex items-center gap-2"><Store/> Store Settings</CardTitle>
        <CardDescription>Update your pharmacy's public information and payment details.</CardDescription>
      </CardHeader>
      <CardContent>
        {isFetching ? (
            <div className="flex justify-center items-center py-10">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
                <Label htmlFor="pharmacyName">Pharmacy Name</Label>
                <Input id="pharmacyName" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input id="location" value={location} onChange={(e) => setLocation(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="paymentDetails">Payment Details (Text)</Label>
            <Textarea
              id="paymentDetails"
              value={paymentDetails}
              onChange={(e) => setPaymentDetails(e.target.value)}
              placeholder="e.g., UPI ID: mypharmacy@upi, or Phone: 9876543210"
            />
             <p className="text-xs text-muted-foreground">Provide your UPI ID or other payment instructions for patients.</p>
          </div>
          <div className="space-y-4">
            <Label htmlFor="qrCode">UPI QR Code Image</Label>
            <div className="flex items-center gap-4">
                {qrCodeUrl && <Image src={qrCodeUrl} alt="UPI QR Code" width={80} height={80} className="rounded-md border p-1" />}
                <Input id="qrCode" type="file" accept="image/*" onChange={handleQrUpload} className="max-w-xs" />
            </div>
            <p className="text-xs text-muted-foreground">Upload a screenshot of your payment QR code. File upload is simulated.</p>
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Settings
            </Button>
          </div>
        </form>
        )}
      </CardContent>
    </Card>
  );
}
