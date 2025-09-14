
"use client";

import { useState, useEffect } from "react";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { User, UserRole } from "@/lib/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Loader2, User as UserIcon, Shield, HeartPulse, Upload, Camera } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApp } from "@/hooks/use-app";

interface UserDetailsProps {
  userId: string;
}

interface HealthRecord {
    personalInfo: { name: string; age: number; gender: string };
    allergies: string[];
    visits: { date: string; doctor: string; summary: string }[];
}

export function UserDetails({ userId }: UserDetailsProps) {
  const [user, setUser] = useState<User | null>(null);
  const { user: adminUser } = useApp();
  const [healthRecords, setHealthRecords] = useState<HealthRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const userDocRef = doc(db, "users", userId);
        const userDocSnap = await getDoc(userDocRef);
        if (userDocSnap.exists()) {
          setUser({ id: userDocSnap.id, ...userDocSnap.data() } as User);
        }

        if (userDocSnap.data()?.role === 'patient') {
            const healthRecordDocRef = doc(db, "healthRecords", userId);
            const healthRecordDocSnap = await getDoc(healthRecordDocRef);
            if (healthRecordDocSnap.exists()) {
            setHealthRecords(healthRecordDocSnap.data() as HealthRecord);
            } else {
            const initialRecords: HealthRecord = {
                    personalInfo: { name: userDocSnap.data()?.name || '', age: 0, gender: "" },
                    allergies: [],
                    visits: [],
                };
            setHealthRecords(initialRecords);
            }
        }
      } catch (error) {
        toast({ title: "Error", description: "Failed to fetch user data.", variant: "destructive" });
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, [userId, toast]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
        if (user) {
            const userDocRef = doc(db, "users", userId);
            await setDoc(userDocRef, user, { merge: true });

            if (user.role === 'doctor') {
                const doctorDocRef = doc(db, "doctors", userId);
                await setDoc(doctorDocRef, { name: user.name, photoURL: user.photoURL }, { merge: true });
            }
        }
        if (healthRecords && user?.role === 'patient') {
            const healthRecordDocRef = doc(db, "healthRecords", userId);
            await setDoc(healthRecordDocRef, healthRecords, { merge: true });
        }
        toast({ title: "Success", description: "User data has been updated." });
        router.push('/admin/dashboard');
    } catch (error) {
        toast({ title: "Error", description: "Failed to save user data.", variant: "destructive" });
    } finally {
        setIsSaving(false);
    }
  };

  const handleUserChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!user) return;
    setUser({ ...user, [e.target.name]: e.target.value });
  };
   
  const handleRoleChange = (value: UserRole) => {
    if (!user) return;
    setUser({ ...user, role: value });
  };
  
  const handleHealthRecordChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (!healthRecords) return;
    const { name, value } = e.target;
    const [section, field] = name.split('.');

    if (section === 'personalInfo') {
        setHealthRecords({
            ...healthRecords,
            personalInfo: { ...healthRecords.personalInfo, [field]: value }
        });
    }
  };
  
  const handleAllergiesChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (!healthRecords) return;
    setHealthRecords({ ...healthRecords, allergies: e.target.value.split(',').map(s => s.trim()) });
  }

  const handlePhotoUpload = () => {
    if (!user) return;
    // This is a simulation. In a real app, you would open a file dialog.
    const seed = Math.random().toString(36).substring(7);
    const newPhotoURL = `https://picsum.photos/seed/${seed}/200/200`;
    setUser({ ...user, photoURL: newPhotoURL });
    toast({ title: "Photo Updated", description: "Placeholder image has been set. Save changes to confirm." });
  };


  if (isLoading) {
    return <div className="flex justify-center items-center py-10"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  if (!user) {
    return <p>User not found.</p>;
  }

  const canEditRole = adminUser?.role === 'admin' && user.role !== 'admin';

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle className="font-headline flex items-center gap-2"><UserIcon /> User Profile</CardTitle>
        </CardHeader>
        <CardContent className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-1 flex flex-col items-center gap-4">
                <Avatar className="h-32 w-32">
                    {user.photoURL ? (
                        <Image src={user.photoURL} alt={user.name} layout="fill" className="object-cover" />
                    ) : (
                        <AvatarFallback className="text-4xl">{user.name.charAt(0)}</AvatarFallback>
                    )}
                </Avatar>
                <Button variant="outline" onClick={handlePhotoUpload}><Camera className="mr-2"/> Change Picture</Button>
            </div>
            <div className="md:col-span-2 space-y-4">
                 <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input id="name" name="name" value={user.name} onChange={handleUserChange} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" name="email" type="email" value={user.email || ''} disabled />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="role">Role</Label>
                    <Select name="role" value={user.role} onValueChange={handleRoleChange} disabled={!canEditRole}>
                        <SelectTrigger id="role">
                            <SelectValue placeholder="Select a role" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="patient">Patient</SelectItem>
                            <SelectItem value="doctor">Doctor</SelectItem>
                            <SelectItem value="pharmacy">Pharmacy Staff</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                    </Select>
                     {!canEditRole && <p className="text-xs text-muted-foreground mt-1">Admins cannot change the roles of other admins.</p>}
                </div>
            </div>
        </CardContent>
      </Card>

      {user.role === 'patient' && healthRecords && (
        <Card>
            <CardHeader>
                <CardTitle className="font-headline flex items-center gap-2"><HeartPulse /> Health Records</CardTitle>
                <CardDescription>View and edit the patient's medical information.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="space-y-4 p-4 border rounded-lg">
                    <h4 className="font-semibold flex items-center gap-2"><UserIcon size={16}/> Personal Information</h4>
                    <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="personalInfo.age">Age</Label>
                            <Input id="personalInfo.age" name="personalInfo.age" type="number" value={healthRecords.personalInfo.age} onChange={handleHealthRecordChange} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="personalInfo.gender">Gender</Label>
                            <Input id="personalInfo.gender" name="personalInfo.gender" value={healthRecords.personalInfo.gender} onChange={handleHealthRecordChange} />
                        </div>
                    </div>
                </div>
                <div className="space-y-2 p-4 border rounded-lg">
                    <h4 className="font-semibold flex items-center gap-2"><Shield size={16} /> Allergies</h4>
                     <Textarea
                        id="allergies"
                        name="allergies"
                        placeholder="Comma-separated list of allergies"
                        value={healthRecords.allergies.join(', ')}
                        onChange={handleAllergiesChange}
                        rows={3}
                     />
                </div>
                 <div className="space-y-2 p-4 border rounded-lg">
                    <h4 className="font-semibold flex items-center gap-2"><HeartPulse size={16} /> Visit History</h4>
                     {healthRecords.visits.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No visit history.</p>
                    ) : (
                        <div className="space-y-3 max-h-60 overflow-y-auto">
                        {healthRecords.visits.map((visit, i) => (
                            <div key={i} className="p-3 bg-secondary/50 rounded-md text-sm">
                                <p><strong>Date:</strong> {visit.date}</p>
                                <p><strong>Doctor:</strong> {visit.doctor}</p>
                                <p><strong>Summary:</strong> {visit.summary}</p>
                            </div>
                        ))}
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
      )}

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Save Changes"}
        </Button>
      </div>
    </div>
  );
}

    