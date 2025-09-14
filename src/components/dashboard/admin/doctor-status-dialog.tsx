
"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Doctor, DoctorStatus } from "@/lib/types";

interface DoctorStatusDialogProps {
  isOpen: boolean;
  onClose: () => void;
  doctor: Doctor;
  onStatusUpdate: (id: string, status: DoctorStatus) => Promise<void>;
}

export function DoctorStatusDialog({ isOpen, onClose, doctor, onStatusUpdate }: DoctorStatusDialogProps) {
  const [status, setStatus] = useState<DoctorStatus>(doctor.status);

  const handleSave = () => {
    onStatusUpdate(doctor.id, status);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Update Doctor Status</DialogTitle>
          <DialogDescription>
            Change the status for Dr. {doctor.name}.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <Label htmlFor="status">Status</Label>
          <Select value={status} onValueChange={(value) => setStatus(value as DoctorStatus)}>
            <SelectTrigger id="status">
              <SelectValue placeholder="Select status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Verified">Verified</SelectItem>
              <SelectItem value="Pending">Pending</SelectItem>
              <SelectItem value="Left">Left</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">Cancel</Button>
          </DialogClose>
          <Button onClick={handleSave}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
