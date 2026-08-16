
"use server";

import { symptomChecker } from "@/ai/flows/ai-symptom-checker";
import { SymptomCheckerInput, SymptomCheckerOutput } from "@/ai/schemas/symptom-checker-schemas";
import { z } from "zod";
import { addDoc, collection, doc, serverTimestamp, updateDoc, getDoc, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { format } from "date-fns";

const SymptomCheckerFormSchema = z.object({
  symptoms: z.string().min(3, "Please describe your symptoms in more detail."),
  age: z.coerce.number().min(0, "Age cannot be negative.").max(120, "Please enter a realistic age."),
  gender: z.enum(['male', 'female', 'other']),
  patientId: z.string().optional(), // Add patientId to the schema
});

type FormState = {
  result?: SymptomCheckerOutput;
  error?: string;
  fields?: Record<string, string>;
};

export async function checkSymptoms(prevState: FormState, formData: FormData): Promise<FormState> {
  const validatedFields = SymptomCheckerFormSchema.safeParse({
    symptoms: formData.get('symptoms'),
    age: formData.get('age'),
    gender: formData.get('gender'),
    patientId: formData.get('patientId'),
  });

  if (!validatedFields.success) {
    return {
      error: "Invalid input. Please check the form and try again.",
      fields: {
        symptoms: formData.get('symptoms')?.toString() ?? '',
        age: formData.get('age')?.toString() ?? '',
        gender: formData.get('gender')?.toString() ?? 'male',
      },
    };
  }
  
  const { patientId, ...symptomInput } = validatedFields.data;

  try {
    const result = await symptomChecker(symptomInput as SymptomCheckerInput);
    
    // If a patient is logged in, save the AI interaction to their health records
    if (patientId) {
      const healthRecordRef = doc(db, "healthRecords", patientId);
      const docSnap = await getDoc(healthRecordRef);

      const newVisit = {
          date: format(new Date(), "yyyy-MM-dd"),
          doctor: "AI Symptom Checker",
          summary: `Symptoms: ${symptomInput.symptoms}. Possible Conditions: ${result.possibleConditions}. Advice: ${result.advice}`
      };

      if (docSnap.exists()) {
        const existingVisits = docSnap.data().visits || [];
        await updateDoc(healthRecordRef, {
            visits: [...existingVisits, newVisit]
        });
      } else {
        // This case is handled by health-records.tsx, but we can be safe
         await setDoc(healthRecordRef, { visits: [newVisit] }, { merge: true });
      }
    }


    return { result };
  } catch (e) {
    console.error(e);
    return {
      error: "An error occurred while analyzing symptoms. Please try again later.",
      fields: validatedFields.data,
    };
  }
}

export async function createAppointment(patientId: string, patientName: string, doctorId: string, doctorName: string, slot: { date: string, time: string}) {
    try {
        const appointmentTime = new Date(`${slot.date}T${slot.time}`);
        const appointmentRef = await addDoc(collection(db, "appointments"), {
            patientId,
            patientName,
            doctorId,
            doctorName,
            time: appointmentTime.toISOString(),
            status: "Confirmed",
            createdAt: serverTimestamp(),
        });
        
        // Remove the booked slot from the doctor's availability
        const doctorRef = doc(db, "doctors", doctorId);
        const doctorSnap = await getDoc(doctorRef);
        if (doctorSnap.exists()) {
            const availability = doctorSnap.data().availability || {};
            const daySlots = availability[slot.date] || [];
            await updateDoc(doctorRef, {
                [`availability.${slot.date}`]: daySlots.filter((t: string) => t !== slot.time)
            });
        }


        // Add appointment to patient's visit history
        const healthRecordRef = doc(db, "healthRecords", patientId);
        const healthRecordSnap = await getDoc(healthRecordRef);
        const newVisit = {
            date: slot.date,
            doctor: `Dr. ${doctorName}`,
            summary: `Appointment booked for ${slot.time}. Reason: Follow-up from symptom check.`
        };

        if (healthRecordSnap.exists()) {
            const existingVisits = healthRecordSnap.data().visits || [];
            await updateDoc(healthRecordRef, {
                visits: [...existingVisits, newVisit]
            });
        } else {
            await setDoc(healthRecordRef, { visits: [newVisit] }, { merge: true });
        }


        return { success: true, appointmentId: appointmentRef.id };
    } catch (error) {
        console.error("Error creating appointment:", error);
        return { success: false, error: "Failed to create appointment." };
    }
}
