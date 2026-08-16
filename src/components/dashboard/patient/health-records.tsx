"use client";

import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { FileText, User, Shield, HeartPulse, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useApp } from "@/hooks/use-app";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

interface HealthRecord {
    personalInfo: { name: string; age: number; gender: string };
    allergies: string[];
    visits: { date: string; doctor: string; summary: string }[];
}

export function HealthRecords() {
  const { user } = useApp();
  const [records, setRecords] = useState<HealthRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchRecords = async () => {
        setIsLoading(true);
        const docRef = doc(db, "healthRecords", user.id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            setRecords(docSnap.data() as HealthRecord);
        } else {
            // Create initial empty record if none exists
            const initialRecords: HealthRecord = {
                personalInfo: { name: user.name, age: 0, gender: "" },
                allergies: [],
                visits: [],
            };
            await setDoc(docRef, initialRecords);
            setRecords(initialRecords);
        }
        setIsLoading(false);
    };

    fetchRecords();
  }, [user]);

  if (isLoading) {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="font-headline flex items-center justify-between">
                    <span>Digital Health Records</span>
                    <FileText className="h-5 w-5 text-primary" />
                </CardTitle>
            </CardHeader>
            <CardContent className="flex justify-center items-center py-10">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </CardContent>
        </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline flex items-center justify-between">
          <span>Digital Health Records</span>
          <FileText className="h-5 w-5 text-primary" />
        </CardTitle>
        <CardDescription className="flex items-center justify-between">
          <span>Your personal medical history.</span>
          <Badge variant={'secondary'}>
            Synced
          </Badge>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Accordion type="single" collapsible defaultValue="item-1">
          <AccordionItem value="item-1">
            <AccordionTrigger>
              <div className="flex items-center gap-2"><User size={16} /> Personal Information</div>
            </AccordionTrigger>
            <AccordionContent>
              <p><strong>Name:</strong> {records?.personalInfo.name}</p>
              <p><strong>Age:</strong> {records?.personalInfo.age || 'N/A'}</p>
              <p><strong>Gender:</strong> {records?.personalInfo.gender || 'N/A'}</p>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="item-2">
            <AccordionTrigger>
              <div className="flex items-center gap-2"><Shield size={16} /> Allergies</div>
            </AccordionTrigger>
            <AccordionContent>
              {records?.allergies.length === 0 ? (
                <p>No known allergies.</p>
              ) : (
                <ul className="list-disc pl-5">
                  {records?.allergies.map((allergy, i) => <li key={i}>{allergy}</li>)}
                </ul>
              )}
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="item-3">
            <AccordionTrigger>
              <div className="flex items-center gap-2"><HeartPulse size={16} /> Visit History</div>
            </AccordionTrigger>
            <AccordionContent className="space-y-3">
              {records?.visits.length === 0 ? (
                <p>No visit history.</p>
              ) : (
                records?.visits.map((visit, i) => (
                  <div key={i} className="p-3 bg-secondary/50 rounded-md">
                    <p><strong>Date:</strong> {visit.date}</p>
                    <p><strong>Doctor:</strong> {visit.doctor}</p>
                    <p><strong>Summary:</strong> {visit.summary}</p>
                  </div>
                ))
              )}
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  );
}
