
"use client";

import { useEffect, useState } from "react";
import { collection, onSnapshot, doc, updateDoc, setDoc, deleteDoc, serverTimestamp } from "firebase/firestore";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { db, secondaryAuth } from "@/lib/firebase";
import { User } from "@/lib/types";
import { ManagementTable } from "./management-table";
import { UserForm } from "./user-form";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

const userColumns = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "email", header: "Email" },
  { accessorKey: "role", header: "Role" },
  { accessorKey: "status", header: "Status" },
];

export function UserManagement() {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "users"), (snapshot) => {
      const usersData: User[] = [];
      snapshot.forEach((doc) => {
        usersData.push({ id: doc.id, ...doc.data() } as User);
      });
      setUsers(usersData.filter(u => u.role !== 'doctor')); // Exclude doctors from this table
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);
  
  const handleFormOpen = (user: User | null = null) => {
    setEditingUser(user);
    setIsFormOpen(true);
  };
  
  const handleFormClose = () => {
    setEditingUser(null);
    setIsFormOpen(false);
  };
  
  const handleSave = async (userData: Partial<User>, password?: string) => {
    try {
      if (editingUser) {
        // Update user
        const userRef = doc(db, "users", editingUser.id);
        await updateDoc(userRef, { name: userData.name, role: userData.role });
        toast({ title: "User Updated", description: "User details have been successfully updated." });
      } else {
        // Add new user
        if (!userData.email || !password || !userData.role) {
            throw new Error("Email, password, and role are required to create a new user.");
        }
        
        // Use the secondary auth instance to create the user
        const userCredential = await createUserWithEmailAndPassword(secondaryAuth, userData.email, password);
        const newUserId = userCredential.user.uid;

        const userPayload: Omit<User, 'id'> = {
            name: userData.name || "Unnamed User",
            email: userData.email,
            role: userData.role,
            status: "Active",
            createdAt: serverTimestamp() as any,
        };
        await setDoc(doc(db, "users", newUserId), userPayload);
        
        // If the role is doctor, create a doctor record as well
        if (userData.role === 'doctor') {
            const doctorPayload = {
                name: userData.name,
                email: userData.email,
                specialty: userData.specialty || 'General',
                location: 'Not specified',
                status: "Pending"
            };
            await setDoc(doc(db, "doctors", newUserId), doctorPayload);
        }

        toast({ title: "User Added", description: "A new user has been added." });
      }
      handleFormClose();
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "An error occurred while saving the user.", variant: "destructive" });
    }
  };
  
  const handleDelete = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this user? This cannot be undone.")) {
      try {
        await deleteDoc(doc(db, "users", id));
        // Note: Deleting from Firebase Auth requires admin privileges and is best done from a backend.
        // This simplified example only removes the Firestore record.
        toast({ title: "User Deleted", description: "The user has been successfully deleted." });
      } catch (error) {
        toast({ title: "Error", description: "An error occurred while deleting the user.", variant: "destructive" });
      }
    }
  };


  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-headline">User Management</h2>
        <Button onClick={() => handleFormOpen()}>Add User</Button>
      </div>
      <ManagementTable
        columns={userColumns}
        data={users}
        isLoading={isLoading}
        onEdit={(id) => handleFormOpen(users.find(u => u.id === id) || null)}
        onDelete={handleDelete}
      />
      {isFormOpen && (
        <UserForm 
          isOpen={isFormOpen}
          onClose={handleFormClose}
          onSave={handleSave}
          user={editingUser}
        />
      )}
    </>
  );
}
