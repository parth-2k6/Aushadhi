"use client";

import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Pill, Search, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { collection, query, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { OrderForm } from "./order-form";
import { useApp } from "@/hooks/use-app";

interface Pharmacy {
    id: string;
    name: string;
    distance: string;
    inventory: { [medicine: string]: { stock: number, price: number } };
}

export interface MedicineInfo {
    medicineName: string;
    pharmacyId: string;
    pharmacyName: string;
    distance: string;
    stock: number;
    price?: number;
}

export function MedicineAvailability() {
  const { user } = useApp();
  const [searchTerm, setSearchTerm] = useState("");
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isOrderFormOpen, setIsOrderFormOpen] = useState(false);
  const [selectedMedicine, setSelectedMedicine] = useState<MedicineInfo | null>(null);


  useEffect(() => {
    const fetchPharmacies = async () => {
        setIsLoading(true);
        const q = query(collection(db, "pharmacies"));
        const querySnapshot = await getDocs(q);
        const pharmacyList: Pharmacy[] = [];
        querySnapshot.forEach((doc) => {
            pharmacyList.push({ id: doc.id, ...doc.data() } as Pharmacy);
        });
        setPharmacies(pharmacyList);
        setIsLoading(false);
    };
    fetchPharmacies();
  }, []);

  const allMedicines = useMemo(() => {
    const medicineList: MedicineInfo[] = [];
    pharmacies.forEach(pharmacy => {
      Object.entries(pharmacy.inventory || {}).forEach(([medicineName, details]) => {
        medicineList.push({
          medicineName: medicineName,
          pharmacyId: pharmacy.id,
          pharmacyName: pharmacy.name,
          distance: pharmacy.distance,
          stock: details.stock,
          price: details.price,
        });
      });
    });
    return medicineList;
  }, [pharmacies]);
  
  const filteredMedicines = useMemo(() => {
      if (!searchTerm.trim()) {
          return allMedicines;
      }
      return allMedicines.filter(med => med.medicineName.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [searchTerm, allMedicines]);
  
  const handleOrderClick = (medicine: MedicineInfo) => {
    setSelectedMedicine(medicine);
    setIsOrderFormOpen(true);
  }


  return (
    <>
    <Card>
      <CardHeader>
        <CardTitle className="font-headline flex items-center justify-between">
          <span>Medicine Inventory</span>
          <Pill className="h-5 w-5 text-primary" />
        </CardTitle>
        <CardDescription>
          Check real-time stock at nearby pharmacies.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={(e) => e.preventDefault()} className="flex gap-2 mb-6">
          <Input 
            placeholder="Search for medicine..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <Button type="submit" size="icon" disabled>
            <Search className="h-4 w-4" />
          </Button>
        </form>
        <div className="space-y-4">
            <h3 className="font-semibold capitalize">
                {searchTerm ? `Results for "${searchTerm}"` : "All Available Medicines"}
            </h3>
            {isLoading ? (
                <div className="flex justify-center py-5"> <Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
            ) : filteredMedicines.length > 0 ? (
                <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2">
                    {filteredMedicines.map((med, i) => (
                        <div key={i} className="flex items-center justify-between p-3 bg-secondary/50 rounded-md">
                            <div>
                                <p className="font-medium capitalize">{med.medicineName}</p>
                                <p className="text-xs text-muted-foreground">{med.pharmacyName} ({med.distance})</p>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="flex flex-col items-end">
                                    <Badge variant={med.stock > 0 ? "default" : "destructive"}>
                                        {med.stock > 0 ? `${med.stock} in stock` : "Out of stock"}
                                    </Badge>
                                    {med.price !== undefined && med.stock > 0 && (
                                        <p className="text-sm font-semibold mt-1">₹{med.price.toFixed(2)}</p>
                                    )}
                                </div>
                                <Button size="sm" disabled={med.stock <= 0} onClick={() => handleOrderClick(med)}>
                                    Order
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="text-sm text-muted-foreground text-center pt-4">No medicines found. Pharmacies may need to update their inventory.</p>
            )}
        </div>
      </CardContent>
    </Card>
     {isOrderFormOpen && selectedMedicine && user && (
        <OrderForm
          isOpen={isOrderFormOpen}
          onClose={() => setIsOrderFormOpen(false)}
          medicine={selectedMedicine}
          patient={{id: user.id, name: user.name}}
        />
      )}
    </>
  );
}
