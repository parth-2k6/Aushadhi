"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Minus, Package, Loader2, Trash2, Pill } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useApp } from "@/hooks/use-app";
import { doc, onSnapshot, updateDoc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { FieldValue, deleteField } from "firebase/firestore";


interface InventoryItem {
  id: string;
  name: string;
  stock: number;
  price: number;
}

export function InventoryManagement() {
  const { user } = useApp();
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newMedicineName, setNewMedicineName] = useState("");
  const [newMedicineStock, setNewMedicineStock] = useState(0);
  const [newMedicinePrice, setNewMedicinePrice] = useState(0);
  const { toast } = useToast();

  useEffect(() => {
    if (!user) return;

    const pharmacyId = user.id;
    const docRef = doc(db, "pharmacies", pharmacyId);

    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        const inventoryArray = Object.entries(data.inventory || {}).map(([name, details]) => ({
          id: name,
          name,
          stock: (details as any).stock as number,
          price: (details as any).price as number,
        }));
        setInventory(inventoryArray);
      } else {
        // If no document exists, create one for the pharmacy user
        const initialPharmacyData = {
          name: user.name,
          inventory: {},
          distance: "0 km" // Placeholder
        };
        setDoc(docRef, initialPharmacyData);
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [user]);
  
  const handleAddMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newMedicineName.trim() || newMedicineStock < 0 || newMedicinePrice < 0) {
      toast({ title: "Invalid Input", description: "Please provide a valid medicine name, stock, and price.", variant: "destructive" });
      return;
    }

    const docRef = doc(db, "pharmacies", user.id);
    try {
      await updateDoc(docRef, {
        [`inventory.${newMedicineName.toLowerCase()}`]: {
          stock: newMedicineStock,
          price: newMedicinePrice
        }
      });
      toast({ title: "Medicine Added", description: `${newMedicineName} has been added to your inventory.` });
      setNewMedicineName("");
      setNewMedicineStock(0);
      setNewMedicinePrice(0);
    } catch (error) {
      toast({ title: "Error", description: "Could not add medicine.", variant: "destructive"});
    }
  }
  
  const handleRemoveMedicine = async (name: string) => {
    if (!user || !window.confirm(`Are you sure you want to remove ${name} from your inventory?`)) return;
    
    const docRef = doc(db, "pharmacies", user.id);
    try {
      await updateDoc(docRef, {
        [`inventory.${name.toLowerCase()}`]: deleteField()
      });
      toast({ title: "Medicine Removed", description: `${name} has been removed from your inventory.` });
    } catch (error) {
      toast({ title: "Error", description: "Could not remove medicine.", variant: "destructive"});
    }
  };

  const handleStockChange = async (name: string, amount: number) => {
    if (!user) return;
    const docRef = doc(db, "pharmacies", user.id);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
        const currentStock = docSnap.data().inventory[name]?.stock || 0;
        const newStock = Math.max(0, currentStock + amount);
        await updateDoc(docRef, {
            [`inventory.${name}.stock`]: newStock
        });
    }
  };
  
  const handleUpdate = async (name: string, field: 'stock' | 'price', valueStr: string) => {
    const newValue = parseInt(valueStr);
    if (isNaN(newValue) || newValue < 0) {
        toast({ title: "Invalid Input", description: "Value must be a positive number.", variant: "destructive" });
        return;
    }
    
    if (!user) return;
    const docRef = doc(db, "pharmacies", user.id);

    try {
        await updateDoc(docRef, {
            [`inventory.${name}.${field}`]: newValue
        });
        toast({ title: "Inventory Updated", description: `${field} for ${name} set to ${newValue}.`});
    } catch(e) {
        toast({ title: "Update Failed", description: "Could not update inventory.", variant: "destructive"});
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline flex items-center gap-2"><Package/>Medicine Inventory</CardTitle>
        <CardDescription>View and update current stock levels and prices.</CardDescription>
      </CardHeader>
      <CardContent>
         <form onSubmit={handleAddMedicine} className="flex flex-col md:flex-row gap-4 mb-6 p-4 border rounded-lg items-end">
          <div className="flex-grow w-full grid gap-2">
            <Label htmlFor="medicineName">Medicine Name</Label>
            <Input 
              id="medicineName"
              placeholder="e.g., Paracetamol"
              value={newMedicineName}
              onChange={(e) => setNewMedicineName(e.target.value)}
            />
          </div>
          <div className="w-full md:w-auto grid gap-2">
            <Label htmlFor="medicineStock">Initial Stock</Label>
            <Input 
              id="medicineStock"
              type="number"
              min="0"
              className="w-full md:w-32"
              value={newMedicineStock}
              onChange={(e) => setNewMedicineStock(parseInt(e.target.value))}
            />
          </div>
          <div className="w-full md:w-auto grid gap-2">
            <Label htmlFor="medicinePrice">Price (₹)</Label>
            <Input 
              id="medicinePrice"
              type="number"
              min="0"
              step="0.01"
              className="w-full md:w-32"
              value={newMedicinePrice}
              onChange={(e) => setNewMedicinePrice(parseFloat(e.target.value))}
            />
          </div>
          <Button type="submit" className="w-full md:w-auto">
            <Pill className="mr-2 h-4 w-4"/> Add Medicine
          </Button>
        </form>

        {isLoading ? (
            <div className="flex justify-center items-center py-10">
                <Loader2 className="h-8 w-8 animate-spin text-primary"/>
            </div>
        ) : inventory.length === 0 ? (
            <p className="text-muted-foreground text-center py-10">No inventory found. Add medicines using the form above to get started.</p>
        ) : (
            <Table>
            <TableHeader>
                <TableRow>
                <TableHead>Medicine</TableHead>
                <TableHead className="text-center">Current Stock</TableHead>
                <TableHead className="text-center">Price (₹)</TableHead>
                <TableHead className="text-right">Actions</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {inventory.map((item) => (
                <TableRow key={item.id}>
                    <TableCell className="font-medium capitalize">{item.name}</TableCell>
                    <TableCell className="text-center">{item.stock}</TableCell>
                    <TableCell className="text-center">{item.price?.toFixed(2)}</TableCell>
                    <TableCell className="text-right space-x-1">
                        <Input 
                            type="number" 
                            className="w-20 inline-block h-9" 
                            defaultValue={item.stock}
                            onBlur={(e) => handleUpdate(item.name, 'stock', e.target.value)}
                            aria-label={`Update stock for ${item.name}`}
                        />
                         <Input 
                            type="number" 
                            className="w-20 inline-block h-9" 
                            defaultValue={item.price}
                            onBlur={(e) => handleUpdate(item.name, 'price', e.target.value)}
                            aria-label={`Update price for ${item.name}`}
                        />
                        <Button size="icon" variant="outline" className="hidden sm:inline-flex" onClick={() => handleStockChange(item.name, 10)}>
                            <Plus className="h-4 w-4" /><span className="sr-only">Add 10 to stock</span>
                        </Button>
                        <Button size="icon" variant="outline" className="hidden sm:inline-flex" onClick={() => handleStockChange(item.name, -10)}>
                            <Minus className="h-4 w-4" /><span className="sr-only">Subtract 10 from stock</span>
                        </Button>
                         <Button size="icon" variant="destructive" onClick={() => handleRemoveMedicine(item.name)}>
                            <Trash2 className="h-4 w-4" /><span className="sr-only">Remove {item.name}</span>
                        </Button>
                    </TableCell>
                </TableRow>
                ))}
            </TableBody>
            </Table>
        )}
      </CardContent>
    </Card>
  );
}
