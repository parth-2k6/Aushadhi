
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, ShoppingCart } from "lucide-react";
import { MedicineInfo } from "./medicine-availability";
import { useToast } from "@/hooks/use-toast";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

interface OrderFormProps {
  isOpen: boolean;
  onClose: () => void;
  medicine: MedicineInfo;
  patient: { id: string; name: string };
}

export function OrderForm({ isOpen, onClose, medicine, patient }: OrderFormProps) {
  const [quantity, setQuantity] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<'online' | 'cash'>('online');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handlePlaceOrder = async () => {
    if (quantity <= 0 || quantity > medicine.stock) {
      toast({
        title: "Invalid Quantity",
        description: `Please enter a quantity between 1 and ${medicine.stock}.`,
        variant: "destructive",
      });
      return;
    }
    setIsLoading(true);
    
    try {
      await addDoc(collection(db, "orders"), {
        patientId: patient.id,
        patientName: patient.name,
        pharmacyId: medicine.pharmacyId,
        pharmacyName: medicine.pharmacyName,
        medicineName: medicine.medicineName,
        quantity: quantity,
        totalPrice: (medicine.price || 0) * quantity,
        status: 'pending',
        paymentMethod: paymentMethod,
        createdAt: serverTimestamp(),
      });
      
      toast({
        title: "Order Placed!",
        description: `Your request for ${medicine.medicineName} has been sent to ${medicine.pharmacyName}.`,
      });
      onClose();
    } catch (error) {
      toast({
        title: "Order Failed",
        description: "There was an error placing your order. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  const totalPrice = (medicine.price || 0) * quantity;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShoppingCart /> Place an Order
          </DialogTitle>
          <DialogDescription>
            You are ordering <span className="font-semibold capitalize">{medicine.medicineName}</span> from <span className="font-semibold">{medicine.pharmacyName}</span>.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-6">
          <div className="space-y-2">
            <Label htmlFor="quantity">Quantity (Max: {medicine.stock})</Label>
            <Input
              id="quantity"
              name="quantity"
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
              min="1"
              max={medicine.stock}
              required
            />
          </div>
          <div className="space-y-3">
              <Label>Payment Method</Label>
              <RadioGroup value={paymentMethod} onValueChange={(val) => setPaymentMethod(val as 'online' | 'cash')} className="flex gap-4">
                <div className="flex items-center space-x-2">
                    <RadioGroupItem value="online" id="online" />
                    <Label htmlFor="online">Pay Online</Label>
                </div>
                <div className="flex items-center space-x-2">
                    <RadioGroupItem value="cash" id="cash" />
                    <Label htmlFor="cash">Cash on Delivery</Label>
                </div>
              </RadioGroup>
          </div>
          <div className="text-right">
            <p className="text-sm text-muted-foreground">Price per item: ₹{medicine.price?.toFixed(2)}</p>
            <p className="font-bold text-lg">Total: ₹{totalPrice.toFixed(2)}</p>
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </DialogClose>
          <Button onClick={handlePlaceOrder} disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Confirm Order
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
