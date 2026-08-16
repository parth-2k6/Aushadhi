"use client";

import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApp } from "@/hooks/use-app";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { format, set } from "date-fns";
import { Loader2, Plus, Trash2, Calendar as CalendarIcon, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type Availability = { [date: string]: string[] };

export function Availability() {
  const { user } = useApp();
  const { toast } = useToast();
  const [availability, setAvailability] = useState<Availability>({});
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [newTime, setNewTime] = useState("09:00");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchAvailability = async () => {
      setIsLoading(true);
      const docRef = doc(db, "doctors", user.id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setAvailability(docSnap.data().availability || {});
      }
      setIsLoading(false);
    };

    fetchAvailability();
  }, [user]);

  const handleAddTime = async () => {
    if (!user || !selectedDate || !newTime) return;

    const dateKey = format(selectedDate, 'yyyy-MM-dd');
    const updatedTimes = [...(availability[dateKey] || []), newTime].sort();
    
    const newAvailability = { ...availability, [dateKey]: updatedTimes };

    try {
      const docRef = doc(db, "doctors", user.id);
      await updateDoc(docRef, { availability: newAvailability });
      setAvailability(newAvailability);
      toast({ title: "Slot Added", description: `Added ${newTime} on ${dateKey}`});
    } catch(e) {
      toast({ title: "Error", description: "Failed to add time slot.", variant: "destructive"});
    }
  };

  const handleRemoveTime = async (timeToRemove: string) => {
    if (!user || !selectedDate) return;

    const dateKey = format(selectedDate, 'yyyy-MM-dd');
    const updatedTimes = (availability[dateKey] || []).filter(time => time !== timeToRemove);

    const newAvailability = { ...availability, [dateKey]: updatedTimes };

    try {
      const docRef = doc(db, "doctors", user.id);
      await updateDoc(docRef, { availability: newAvailability });
      setAvailability(newAvailability);
      toast({ title: "Slot Removed", description: `Removed ${timeToRemove} on ${dateKey}`});
    } catch(e) {
      toast({ title: "Error", description: "Failed to remove time slot.", variant: "destructive"});
    }
  };

  const formattedDate = selectedDate ? format(selectedDate, 'yyyy-MM-dd') : '';
  const timesForSelectedDate = availability[formattedDate] || [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline flex items-center gap-2"><CalendarIcon /> Manage Availability</CardTitle>
        <CardDescription>Add or remove appointment slots from your schedule.</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
            <div className="flex justify-center items-center py-10"><Loader2 className="h-8 w-8 animate-spin" /></div>
        ) : (
            <div className="grid md:grid-cols-2 gap-8">
                <div>
                    <h3 className="font-semibold text-center mb-2">Select a Date</h3>
                    <div className="flex justify-center">
                         <Calendar
                            mode="single"
                            selected={selectedDate}
                            onSelect={setSelectedDate}
                            disabled={(date) => date < new Date(new Date().setDate(new Date().getDate() - 1))}
                            className="rounded-md border"
                        />
                    </div>
                </div>
                <div>
                    <h3 className="font-semibold mb-4">Available Slots for {selectedDate ? format(selectedDate, "PPP") : '...'}</h3>
                    <div className="flex gap-2 mb-4">
                        <Input
                        type="time"
                        value={newTime}
                        onChange={(e) => setNewTime(e.target.value)}
                        />
                        <Button onClick={handleAddTime}><Plus className="mr-2 h-4 w-4" /> Add Slot</Button>
                    </div>

                    {timesForSelectedDate.length > 0 ? (
                        <div className="space-y-2 max-h-60 overflow-y-auto">
                        {timesForSelectedDate.map(time => (
                            <div key={time} className="flex items-center justify-between p-2 bg-secondary rounded-md">
                                <span className="font-mono flex items-center gap-2"><Clock size={14}/> {time}</span>
                                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => handleRemoveTime(time)}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        ))}
                        </div>
                    ) : (
                        <p className="text-sm text-muted-foreground text-center py-8">No slots added for this date.</p>
                    )}
                </div>
            </div>
        )}
      </CardContent>
    </Card>
  );
}
