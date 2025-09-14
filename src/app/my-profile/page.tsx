
"use client";

import { useState, useEffect } from "react";
import { useApp } from "@/hooks/use-app";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Camera, User as UserIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import Image from "next/image";

export default function MyProfilePage() {
  const { user, updateUserProfile } = useApp();
  const router = useRouter();
  const { toast } = useToast();

  const [name, setName] = useState("");
  const [photoURL, setPhotoURL] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhotoURL(user.photoURL);
    }
  }, [user]);

  if (!user) {
    // Or a loading spinner
    return null;
  }
  
  const handlePhotoUpload = () => {
    // This is a simulation. In a real app, this would open a file picker.
    const seed = Math.random().toString(36).substring(7);
    const newPhotoURL = `https://picsum.photos/seed/${seed}/200/200`;
    setPhotoURL(newPhotoURL);
    toast({ title: "Profile Picture Updated", description: "A new placeholder image has been selected. Click 'Save Changes' to apply." });
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
        toast({ title: "Name is required", variant: "destructive" });
        return;
    }
    setIsLoading(true);
    try {
        await updateUserProfile({
            displayName: name,
            photoURL: photoURL,
        });
        toast({ title: "Profile Updated", description: "Your profile has been successfully updated." });
        router.push(`/${user.role}/dashboard`);
    } catch (error) {
        toast({ title: "Update Failed", description: (error as Error).message, variant: "destructive" });
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-8 px-4 max-w-2xl">
      <h1 className="text-3xl font-headline mb-8">My Profile</h1>
       <form onSubmit={handleSubmit}>
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><UserIcon /> Personal Information</CardTitle>
                <CardDescription>Update your public profile details.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="flex flex-col items-center gap-4">
                    <Avatar className="h-32 w-32">
                        {photoURL ? (
                            <Image src={photoURL} alt={name} layout="fill" className="object-cover" />
                        ) : (
                            <AvatarFallback className="text-4xl">{name.charAt(0)}</AvatarFallback>
                        )}
                    </Avatar>
                    <Button type="button" variant="outline" onClick={handlePhotoUpload}>
                        <Camera className="mr-2"/> 
                        {photoURL ? "Change Picture" : "Upload Picture"}
                    </Button>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input id="email" value={user.email || ""} disabled />
                </div>
            </CardContent>
            <CardFooter>
                 <Button type="submit" disabled={isLoading}>
                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Changes
                </Button>
            </CardFooter>
        </Card>
      </form>
    </div>
  );
}
