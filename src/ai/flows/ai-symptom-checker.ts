'use server';
/**
 * @fileOverview An AI symptom checker flow that also recommends doctors.
 *
 * - symptomChecker - A function that takes symptom inputs and returns possible conditions, advice, and recommended doctors.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Doctor } from '@/lib/types';
import { SymptomCheckerInputSchema, SymptomCheckerOutputSchema, GetDoctorsInputSchema, GetDoctorsOutputSchema, SymptomCheckerInput, SymptomCheckerOutput } from '@/ai/schemas/symptom-checker-schemas';


// Define a tool to get doctors from Firestore
const getDoctorsTool = ai.defineTool(
  {
    name: 'getDoctorsBySpecialty',
    description: 'Get a list of doctors based on their specialty.',
    inputSchema: GetDoctorsInputSchema,
    outputSchema: GetDoctorsOutputSchema,
  },
  async ({ specialty }) => {
    console.log(`Searching for doctors with specialty: ${specialty}`);
    const doctors: Doctor[] = [];
    const doctorsCollection = collection(db, 'doctors');

    // Firestore queries are case-sensitive. We can't do a case-insensitive search directly.
    // A common workaround is to store a lowercase version of the field.
    // Since we don't have that, we'll fetch verified doctors and filter client-side,
    // making sure the comparison is robust.
    const q = query(doctorsCollection, where("status", "==", "Verified"));
    const querySnapshot = await getDocs(q);

    const lowerCaseSpecialty = specialty.toLowerCase();

    querySnapshot.forEach((doc) => {
        const doctorData = doc.data() as Doctor;
        // Perform a case-insensitive match on the specialty.
        if (doctorData.specialty && doctorData.specialty.toLowerCase().includes(lowerCaseSpecialty)) {
            doctors.push({ id: doc.id, ...doctorData });
        }
    });

    console.log(`Found ${doctors.length} doctors.`);
    return doctors;
  }
);


// Define the main prompt for symptom checking
const symptomCheckerPrompt = ai.definePrompt({
  name: 'symptomCheckerPrompt',
  input: {schema: SymptomCheckerInputSchema},
  output: {schema: SymptomCheckerOutputSchema},
  prompt: `You are an AI symptom checker that suggests possible conditions, a recommended specialty, and advice.
  
  Based on the following symptoms, age, and gender, provide a comma-separated list of possible conditions, a single medical specialty to consult, and a paragraph of general advice.

  For general symptoms like cough, fever, or body aches, recommend a "Physician".
  For symptoms related to the head, nerves, or brain like "headache" or "dizziness", recommend a "Neurologist".

  Symptoms: {{{symptoms}}}
  Age: {{{age}}}
  Gender: {{{gender}}}
  `,
  tools: [getDoctorsTool], // Make the tool available to the prompt
});


// Define the main flow that orchestrates the process
const symptomCheckerFlow = ai.defineFlow(
  {
    name: 'symptomCheckerFlow',
    inputSchema: SymptomCheckerInputSchema,
    outputSchema: SymptomCheckerOutputSchema,
  },
  async (input) => {
    // 1. Get initial diagnosis and recommended specialty
    const { output: initialOutput } = await symptomCheckerPrompt(input);
    if (!initialOutput) {
        throw new Error('Failed to get initial diagnosis from AI.');
    }

    // 2. Use the recommended specialty to find doctors
    let doctors: Doctor[] = [];
    if (initialOutput.recommendedSpecialty) {
        doctors = await getDoctorsTool({ specialty: initialOutput.recommendedSpecialty });
    }

    // 3. Return the combined result
    return {
        ...initialOutput,
        recommendedDoctors: doctors,
    };
  }
);

// Exported function to be called from the server action
export async function symptomChecker(input: SymptomCheckerInput): Promise<SymptomCheckerOutput> {
  return symptomCheckerFlow(input);
}
