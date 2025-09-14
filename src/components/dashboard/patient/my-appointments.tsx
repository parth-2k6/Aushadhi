
"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/hooks/use-app";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Calendar, QrCode, Download, Eye } from "lucide-react";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import QRCode from "qrcode.react";

interface Appointment {
  id: string;
  doctorName: string;
  time: string;
  status: 'Confirmed' | 'Completed' | 'Cancelled';
  prescriptionUrl?: string;
  doctor: {
    id: string;
    name: string;
    specialty: string;
  };
}

export function MyAppointments() {
  const { user } = useApp();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [viewingQrCode, setViewingQrCode] = useState<Appointment | null>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!user) return;

    const q = query(collection(db, "appointments"), where("patientId", "==", user.id));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const appts: Appointment[] = [];
      querySnapshot.forEach((doc) => {
        appts.push({ id: doc.id, ...doc.data() } as Appointment);
      });
      setAppointments(appts.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()));
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [user]);
  
  const generateQrValue = (appt: Appointment) => {
      const appointmentDate = new Date(appt.time);
      return JSON.stringify({
          appointmentId: appt.id,
          patientName: user?.name,
          doctorName: appt.doctorName,
          date: format(appointmentDate, 'yyyy-MM-dd'),
          time: format(appointmentDate, 'HH:mm'),
      });
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="font-headline flex items-center gap-2">
            <Calendar /> My Appointments
          </CardTitle>
          <CardDescription>View your upcoming and past appointments.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center items-center py-10">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : appointments.length === 0 ? (
            <p className="text-muted-foreground text-center py-10">You have no appointments scheduled.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Doctor</TableHead>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {appointments.map((appt) => (
                  <TableRow key={appt.id}>
                    <TableCell className="font-medium">{appt.doctorName}</TableCell>
                    <TableCell>{isClient ? format(new Date(appt.time), "PPP, p") : ''}</TableCell>
                    <TableCell>
                      <Badge variant={appt.status === 'Confirmed' ? 'default' : 'secondary'}>
                        {appt.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      {appt.status === 'Confirmed' && (
                        <Button variant="outline" size="sm" onClick={() => setViewingQrCode(appt)}>
                          <QrCode className="mr-2 h-4 w-4" />
                          View QR Code
                        </Button>
                      )}
                      {appt.prescriptionUrl && (
                          <>
                            <Button asChild variant="outline" size="sm">
                                <a href={appt.prescriptionUrl} target="_blank" rel="noopener noreferrer">
                                  <Eye className="mr-2 h-4 w-4" />
                                  View Prescription
                                </a>
                            </Button>
                            <Button asChild variant="outline" size="sm">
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

      {viewingQrCode && (
        <Dialog open={!!viewingQrCode} onOpenChange={(isOpen) => !isOpen && setViewingQrCode(null)}>
          <DialogContent className="sm:max-w-md">
             <div className="flex flex-col items-center text-center">
                <DialogHeader>
                    <DialogTitle className="text-2xl font-headline">Appointment QR Code</DialogTitle>
                    <DialogDescription>
                        Show this QR code at the clinic for your appointment with {viewingQrCode.doctorName}.
                    </DialogDescription>
                </DialogHeader>
                <div className="my-6 p-4 border rounded-lg inline-block">
                    <QRCode value={generateQrValue(viewingQrCode)} size={256} />
                </div>
                 <p className="text-sm text-muted-foreground">Appointment ID: {viewingQrCode.id}</p>
                 <p className="text-sm text-muted-foreground">Date: {isClient ? format(new Date(viewingQrCode.time), "PPP, p") : ''}</p>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
