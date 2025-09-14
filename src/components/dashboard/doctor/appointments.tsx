
"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Loader2, Upload, Download, Edit, Eye } from "lucide-react";
import { useApp } from "@/hooks/use-app";
import { collection, query, where, onSnapshot, doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { format } from "date-fns";
import { PrescriptionFormDialog } from "./prescription-form-dialog";
import { Appointment } from "@/lib/types";
import Image from 'next/image';

export function Appointments() {
  const { user } = useApp();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!user) return;

    const q = query(collection(db, "appointments"), where("doctorId", "==", user.id));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const appts: Appointment[] = [];
      querySnapshot.forEach((doc) => {
        appts.push({ id: doc.id, ...doc.data() } as Appointment);
      });
      // Sort by soonest first
      setAppointments(appts.sort((a,b) => new Date(a.time).getTime() - new Date(b.time).getTime()));
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [user]);
  
  const handleStatusChange = async (id: string, status: Appointment['status']) => {
    const docRef = doc(db, "appointments", id);
    await updateDoc(docRef, { status });
  }

  const handleCreationComplete = async () => {
    setEditingAppointment(null);
  };

  return (
    <>
    <Card>
      <CardHeader>
        <CardTitle className="font-headline">Upcoming Appointments</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex justify-center items-center py-10">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : appointments.length === 0 ? (
          <p className="text-muted-foreground text-center">No appointments scheduled.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Patient</TableHead>
                <TableHead>Date & Time</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {appointments.map((appt) => (
                <TableRow key={appt.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar>
                        {/* In a real app, you would fetch the patient's photoURL */}
                        <AvatarFallback>{appt.patientName.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <span className="font-medium">{appt.patientName}</span>
                    </div>
                  </TableCell>
                  <TableCell>{isClient ? format(new Date(appt.time), "PPP, p") : ''}</TableCell>
                  <TableCell>
                      <Badge variant={appt.status === 'Confirmed' ? 'default' : appt.status === 'Completed' ? 'secondary' : 'outline'}>
                          {appt.status}
                      </Badge>
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    {appt.status === 'Confirmed' && (
                        <Button size="sm" variant="outline" onClick={() => handleStatusChange(appt.id, 'Completed')}>Mark as Completed</Button>
                    )}
                     {appt.status !== 'Cancelled' && appt.status !== 'Completed' && (
                        <Button size="sm" variant="destructive" onClick={() => handleStatusChange(appt.id, 'Cancelled')}>Cancel</Button>
                     )}
                     {appt.status === 'Completed' && (
                         <Button size="sm" onClick={() => setEditingAppointment(appt)}>
                            {appt.prescriptionUrl ? <Edit className="mr-2 h-4 w-4" /> : <Upload className="mr-2 h-4 w-4" />}
                            {appt.prescriptionUrl ? 'Re-create Prescription' : 'Create Prescription'}
                         </Button>
                     )}
                     {appt.prescriptionUrl && (
                        <>
                        <Button asChild size="sm" variant="outline">
                             <a href={appt.prescriptionUrl} target="_blank" rel="noopener noreferrer">
                                <Eye className="mr-2 h-4 w-4" />
                                View Prescription
                            </a>
                        </Button>
                        <Button asChild size="sm" variant="outline">
                            <a href={appt.prescriptionUrl} download={`prescription-${appt.id}.pdf`}>
                                <Download className="mr-2 h-4 w-4" />
                                Download PDF
                            </a>
                        </Button>
                        </>
                     )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
     {editingAppointment && (
        <PrescriptionFormDialog
            isOpen={!!editingAppointment}
            onClose={() => setEditingAppointment(null)}
            appointment={editingAppointment}
            onCreationComplete={handleCreationComplete}
        />
     )}
    </>
  );
}
