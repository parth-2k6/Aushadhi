
"use client";

import { useEffect, useState } from "react";
import { collection, onSnapshot, doc, updateDoc, setDoc, deleteDoc } from "firebase/firestore";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { db, secondaryAuth } from "@/lib/firebase";
import { Doctor, User, DoctorStatus } from "@/lib/types";
import { ManagementTable } from "./management-table";
import { Button } from "@/components/ui/button";
import { DoctorForm } from "./doctor-form";
import { useToast } from "@/hooks/use-toast";
import { DoctorStatusDialog } from "./doctor-status-dialog";

const doctorColumns = [
    { accessorKey: "name", header: "Name" },
    { accessorKey: "specialty", header: "Specialty" },
    { accessorKey: "location", header: "Location" },
    { accessorKey: "status", header: "Status" },
];

export function DoctorManagement() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "doctors"), (snapshot) => {
      const doctorsData: Doctor[] = [];
      snapshot.forEach((doc) => {
        doctorsData.push({ id: doc.id, role: 'doctor', ...doc.data() } as Doctor);
      });
      setDoctors(doctorsData);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);
  
  const handleFormOpen = (doctor: Doctor | null = null) => {
    setEditingDoctor(doctor);
    setIsFormOpen(true);
  };
  
  const handleFormClose = () => {
    setEditingDoctor(null);
    setIsFormOpen(false);
  };
  
  const handleStatusDialogOpen = (doctor: Doctor) => {
    setEditingDoctor(doctor);
    setIsStatusDialogOpen(true);
  };

  const handleStatusDialogClose = () => {
    setEditingDoctor(null);
    setIsStatusDialogOpen(false);
  };

  const handleSave = async (doctorData: Partial<Doctor>, password?: string) => {
    try {
      if (editingDoctor) {
        const docRef = doc(db, "doctors", editingDoctor.id);
        const userRef = doc(db, "users", editingDoctor.id);
        await updateDoc(docRef, { name: doctorData.name, specialty: doctorData.specialty, location: doctorData.location });
        await updateDoc(userRef, { name: doctorData.name });
        toast({ title: "Doctor Updated", description: "Doctor details have been successfully updated." });
      } else {
        if (!doctorData.email || !password) {
            throw new Error("Email and password are required to create a new doctor.");
        }
        
        const userCredential = await createUserWithEmailAndPassword(secondaryAuth, doctorData.email, password);
        const newDoctorId = userCredential.user.uid;

        const doctorPayload: Omit<Doctor, 'id'> = {
            name: doctorData.name!,
            email: doctorData.email,
            specialty: doctorData.specialty!,
            location: doctorData.location!,
            status: "Pending"
        };
        const userPayload: User = {
            id: newDoctorId,
            name: doctorData.name || "Unnamed Doctor",
            email: doctorData.email,
            role: 'doctor',
            status: 'Active'
        }

        await setDoc(doc(db, "doctors", newDoctorId), doctorPayload);
        await setDoc(doc(db, "users", newDoctorId), userPayload);
        
        toast({ title: "Doctor Added", description: "A new doctor has been added and is pending verification." });
      }
      handleFormClose();
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "An error occurred while saving the doctor.", variant: "destructive" });
    }
  };

  const handleStatusUpdate = async (id: string, status: DoctorStatus) => {
    const docRef = doc(db, "doctors", id);
    try {
      await updateDoc(docRef, { status: status });
      toast({ title: "Doctor Status Updated", description: `The doctor's status has been set to ${status}.` });
      handleStatusDialogClose();
    } catch (error) {
      toast({ title: "Error", description: "Failed to update doctor status.", variant: "destructive" });
    }
  };
  
  const handleDelete = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this doctor? This will also delete their user account and cannot be undone.")) {
      try {
        await deleteDoc(doc(db, "doctors", id));
        await deleteDoc(doc(db, "users", id));
        toast({ title: "Doctor Deleted", description: "The doctor has been successfully deleted from records." });
      } catch (error) {
        toast({ title: "Error", description: "An error occurred while deleting the doctor.", variant: "destructive" });
      }
    }
  };

  return (
    <>
       <div className="flex items-center justify-between mt-8 mb-4">
        <h2 className="text-2xl font-headline">Doctor Management</h2>
        <Button onClick={() => handleFormOpen()}>Add Doctor</Button>
      </div>
      <ManagementTable
        columns={doctorColumns}
        data={doctors}
        isLoading={isLoading}
        onEdit={(id) => handleFormOpen(doctors.find(d => d.id === id) || null)}
        onDelete={handleDelete}
        onChangeStatus={(id) => handleStatusDialogOpen(doctors.find(d => d.id === id)!)}
      />
      {isFormOpen && (
        <DoctorForm
          isOpen={isFormOpen}
          onClose={handleFormClose}
          onSave={handleSave}
          doctor={editingDoctor}
        />
      )}
       {isStatusDialogOpen && editingDoctor && (
        <DoctorStatusDialog
          isOpen={isStatusDialogOpen}
          onClose={handleStatusDialogClose}
          doctor={editingDoctor}
          onStatusUpdate={handleStatusUpdate}
        />
      )}
    </>
  );
}
