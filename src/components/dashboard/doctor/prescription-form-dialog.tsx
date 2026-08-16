
"use client";

import { useState, useRef, useEffect } from "react";
import jsPDF from "jspdf";
import QRCode from "qrcode.react";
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
import { Loader2, FileUp, Plus, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Appointment } from "@/lib/types";
import { format } from "date-fns";
import { useApp } from "@/hooks/use-app";

interface PrescriptionFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  appointment: Appointment;
  onCreationComplete: () => void;
}

interface Medicine {
  name: string;
  dosage: string;
  duration: string;
}

export function PrescriptionFormDialog({ isOpen, onClose, appointment, onCreationComplete }: PrescriptionFormDialogProps) {
  const { user: doctor } = useApp();
  const [isGenerating, setIsGenerating] = useState(false);
  const [medicines, setMedicines] = useState<Medicine[]>([{ name: "", dosage: "", duration: "" }]);
  const { toast } = useToast();
  const qrCodeRef = useRef<HTMLDivElement>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleMedicineChange = (index: number, field: keyof Medicine, value: string) => {
    const updatedMedicines = [...medicines];
    updatedMedicines[index][field] = value;
    setMedicines(updatedMedicines);
  };

  const addMedicineField = () => {
    setMedicines([...medicines, { name: "", dosage: "", duration: "" }]);
  };

  const removeMedicineField = (index: number) => {
    if (medicines.length > 1) {
      const updatedMedicines = medicines.filter((_, i) => i !== index);
      setMedicines(updatedMedicines);
    }
  };

  const generateAndSavePdf = async () => {
    if (medicines.some(m => !m.name || !m.dosage || !m.duration)) {
      toast({ title: "Incomplete Information", description: "Please fill out all medicine fields.", variant: "destructive" });
      return;
    }

    setIsGenerating(true);

    try {
      const pdf = new jsPDF();
      
      // Header
      pdf.setFontSize(20);
      pdf.setFont("helvetica", "bold");
      pdf.text("Prescription", 105, 20, { align: "center" });

      // Doctor & Patient Info
      pdf.setFontSize(12);
      pdf.setFont("helvetica", "normal");
      pdf.text(`Dr. ${doctor?.name}`, 20, 40);
      pdf.text(`Patient: ${appointment.patientName}`, 20, 45);
      pdf.text(`Date: ${isClient ? format(new Date(appointment.time), "PPP, p") : ''}`, 20, 50);

      // Line Separator
      pdf.line(20, 55, 190, 55);

      // Medicines Table Header
      pdf.setFont("helvetica", "bold");
      pdf.text("Medicine", 20, 65);
      pdf.text("Dosage", 100, 65);
      pdf.text("Duration", 150, 65);
      pdf.setFont("helvetica", "normal");

      // Medicines List
      let yPos = 75;
      medicines.forEach(med => {
        pdf.text(med.name, 20, yPos);
        pdf.text(med.dosage, 100, yPos);
        pdf.text(med.duration, 150, yPos);
        yPos += 7;
      });

      // QR Code
      if (qrCodeRef.current) {
        const canvas = qrCodeRef.current.querySelector('canvas');
        if (canvas) {
          const qrCodeImage = canvas.toDataURL("image/png");
          pdf.addImage(qrCodeImage, 'PNG', 160, yPos > 250 ? 250 : yPos, 30, 30);
        }
      }
      
      // Get the PDF as a data URI
      const pdfDataUri = pdf.output('datauristring');

      // Update the appointment with the data URI
      const appointmentRef = doc(db, "appointments", appointment.id);
      await updateDoc(appointmentRef, { prescriptionUrl: pdfDataUri });

      toast({
        title: "Prescription Generated!",
        description: `A prescription PDF has been created and attached to the appointment.`
      });

      // Optional: still allow the doctor to download it immediately
      pdf.save(`prescription-${appointment.id}.pdf`);
      
      onCreationComplete();
      onClose();

    } catch (error) {
      toast({
        title: "Generation Failed",
        description: "There was an error creating the prescription PDF.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };
  
  const qrValue = JSON.stringify({
      appointmentId: appointment.id,
      patientId: appointment.patientId,
      patientName: appointment.patientName,
      doctorId: doctor?.id,
      doctorName: doctor?.name,
      medicines: medicines.map(m => m.name),
  });

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileUp /> Create Digital Prescription
          </DialogTitle>
          <DialogDescription>
            For {appointment.patientName} on {isClient ? format(new Date(appointment.time), "PPP") : ''}. The generated PDF will be attached to the appointment.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-4 max-h-[60vh] overflow-y-auto pr-4">
          {medicines.map((med, index) => (
            <div key={index} className="flex flex-col sm:flex-row gap-4 items-end p-4 border rounded-lg">
              <div className="grid gap-2 flex-1 w-full">
                <Label htmlFor={`med-name-${index}`}>Medicine Name</Label>
                <Input id={`med-name-${index}`} value={med.name} onChange={(e) => handleMedicineChange(index, 'name', e.target.value)} placeholder="e.g., Paracetamol 500mg"/>
              </div>
              <div className="grid gap-2 w-full sm:w-auto">
                 <Label htmlFor={`med-dosage-${index}`}>Dosage</Label>
                <Input id={`med-dosage-${index}`} value={med.dosage} onChange={(e) => handleMedicineChange(index, 'dosage', e.target.value)} placeholder="e.g., 1-0-1" className="sm:w-28"/>
              </div>
              <div className="grid gap-2 w-full sm:w-auto">
                 <Label htmlFor={`med-duration-${index}`}>Stop Days</Label>
                <Input id={`med-duration-${index}`} value={med.duration} onChange={(e) => handleMedicineChange(index, 'duration', e.target.value)} placeholder="e.g., 5 days" className="sm:w-28" />
              </div>
              <Button size="icon" variant="destructive" onClick={() => removeMedicineField(index)} disabled={medicines.length === 1}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
           <Button variant="outline" onClick={addMedicineField} className="w-full">
            <Plus className="mr-2 h-4 w-4" /> Add Another Medicine
           </Button>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={isGenerating}>
              Cancel
            </Button>
          </DialogClose>
          <Button onClick={generateAndSavePdf} disabled={isGenerating}>
            {isGenerating ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : null}
            Generate & Save PDF
          </Button>
        </DialogFooter>
        <div style={{ display: 'none' }} ref={qrCodeRef}>
            <QRCode value={qrValue} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
