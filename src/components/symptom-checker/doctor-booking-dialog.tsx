
"use client";

import { useState, useEffect } from 'react';
import QRCode from 'qrcode.react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Doctor, User } from '@/lib/types';
import { createAppointment } from '@/app/symptom-checker/actions';
import { useToast } from '@/hooks/use-toast';
import { Loader2, CalendarCheck, MapPin, Stethoscope, Calendar as CalendarIcon, Clock } from 'lucide-react';
import { getDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Calendar } from '../ui/calendar';
import { format } from 'date-fns';
import { Badge } from '../ui/badge';

interface DoctorBookingDialogProps {
  doctor: Doctor;
  patient: User;
  isOpen: boolean;
  onClose: () => void;
}

type Availability = { [date: string]: string[] };

export function DoctorBookingDialog({ doctor, patient, isOpen, onClose }: DoctorBookingDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [appointmentDetails, setAppointmentDetails] = useState<{ id: string; qrValue: string } | null>(null);
  const { toast } = useToast();
  const [availability, setAvailability] = useState<Availability>({});
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [step, setStep] = useState<'selectSlot' | 'confirm' | 'booked'>('selectSlot');
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    
    // Reset state on open
    setIsLoading(true);
    setStep('selectSlot');
    setAppointmentDetails(null);
    setSelectedTime(null);

    const fetchAvailability = async () => {
      const doctorRef = doc(db, "doctors", doctor.id);
      const docSnap = await getDoc(doctorRef);
      if (docSnap.exists()) {
        setAvailability(docSnap.data().availability || {});
      }
      setIsLoading(false);
    };
    fetchAvailability();
  }, [isOpen, doctor.id]);

  const handleConfirmBooking = async () => {
    if (!selectedDate || !selectedTime) return;

    setIsLoading(true);
    const result = await createAppointment(patient.id, patient.name, doctor.id, doctor.name, {
      date: format(selectedDate, 'yyyy-MM-dd'),
      time: selectedTime,
    });
    setIsLoading(false);

    if (result.success && result.appointmentId) {
        const qrValue = JSON.stringify({
          appointmentId: result.appointmentId,
          patientName: patient.name,
          doctorName: doctor.name,
          date: format(selectedDate, 'yyyy-MM-dd'),
          time: selectedTime,
        });

      setAppointmentDetails({
        id: result.appointmentId,
        qrValue: qrValue,
      });
      setStep('booked');
      toast({
        title: 'Appointment Booked!',
        description: `Your appointment with ${doctor.name} has been confirmed.`,
      });
    } else {
      toast({
        title: 'Booking Failed',
        description: result.error || 'Could not book the appointment. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const closeAndReset = () => {
    setAppointmentDetails(null);
    setStep('selectSlot');
    onClose();
  };
  
  const formattedDate = selectedDate ? format(selectedDate, 'yyyy-MM-dd') : '';
  const availableTimes = formattedDate ? availability[formattedDate] || [] : [];
  
  const renderSlotSelection = () => (
    <>
      <DialogHeader>
        <DialogTitle className="font-headline">Book an Appointment with {doctor.name}</DialogTitle>
        <DialogDescription>Select a date and time from the available slots below.</DialogDescription>
      </DialogHeader>
      <div className="grid md:grid-cols-2 gap-6 py-4">
        <div>
          <h4 className="font-semibold text-center mb-2">Select Date</h4>
          <div className="flex justify-center">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => {
                setSelectedDate(date);
                setSelectedTime(null);
              }}
              disabled={(date) => date < new Date(new Date().setDate(new Date().getDate() - 1))}
              className="rounded-md border"
            />
          </div>
        </div>
        <div>
           <h4 className="font-semibold text-center mb-2">Select Time</h4>
            {isLoading ? (
                <div className="flex justify-center items-center h-full"><Loader2 className="h-6 w-6 animate-spin" /></div>
            ) : availableTimes.length > 0 ? (
                <div className="grid grid-cols-3 gap-2">
                    {availableTimes.map(time => (
                        <Button 
                            key={time}
                            variant={selectedTime === time ? 'default' : 'outline'}
                            onClick={() => setSelectedTime(time)}
                        >
                            {time}
                        </Button>
                    ))}
                </div>
            ) : (
                 <p className="text-sm text-muted-foreground text-center pt-10">No available slots for this date.</p>
            )}
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button onClick={() => setStep('confirm')} disabled={!selectedTime || !selectedDate}>
            Next
        </Button>
      </DialogFooter>
    </>
  );

  const renderConfirmation = () => (
      <>
        <DialogHeader>
          <DialogTitle className="font-headline">Confirm Your Appointment</DialogTitle>
        </DialogHeader>
        <div className="py-4 space-y-4">
            <h3 className="text-lg font-semibold">{doctor.name}</h3>
            <p className="text-muted-foreground flex items-center gap-2"><Stethoscope size={16}/> {doctor.specialty}</p>
            <p className="text-muted-foreground flex items-center gap-2"><MapPin size={16}/> {doctor.location}</p>
             <div className="p-4 bg-accent rounded-md">
                 <p className="font-semibold flex items-center gap-2">
                    <CalendarIcon size={16}/> Appointment Time
                 </p>
                 <p className="text-accent-foreground text-lg ml-8">
                     {isClient && selectedDate ? format(selectedDate, 'EEEE, LLLL d, yyyy') : ''} at {selectedTime}
                 </p>
             </div>
        </div>
        <DialogFooter>
            <Button variant="outline" onClick={() => setStep('selectSlot')} disabled={isLoading}>Back</Button>
            <Button onClick={handleConfirmBooking} disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                <CalendarCheck className="mr-2 h-4 w-4" />
                Confirm Booking
            </Button>
        </DialogFooter>
      </>
  );

  const renderBooked = () => (
     <div className="flex flex-col items-center text-center">
          <DialogHeader>
          <DialogTitle className="text-2xl font-headline">Appointment Confirmed!</DialogTitle>
          <DialogDescription>
              Your appointment with {doctor.name} is booked. You can view this QR code anytime in your dashboard.
          </DialogDescription>
          </DialogHeader>
          {appointmentDetails?.qrValue && (
            <div className="my-6 p-4 border rounded-lg inline-block">
                <QRCode value={appointmentDetails.qrValue} size={192} />
            </div>
          )}
           <p className="text-sm text-muted-foreground">Appointment ID: {appointmentDetails?.id}</p>
           <DialogFooter className="mt-6 w-full">
               <Button onClick={closeAndReset} className="w-full">Done</Button>
           </DialogFooter>
     </div>
  );


  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl">
        {step === 'selectSlot' && renderSlotSelection()}
        {step === 'confirm' && renderConfirmation()}
        {step === 'booked' && renderBooked()}
      </DialogContent>
    </Dialog>
  );
}
