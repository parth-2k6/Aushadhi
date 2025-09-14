import {z} from 'genkit';

// Define schemas for tools, inputs, and outputs
export const GetDoctorsInputSchema = z.object({
  specialty: z.string().describe('The medical specialty to search for (e.g., "Cardiologist").'),
});

export const GetDoctorsOutputSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    specialty: z.string(),
    location: z.string(),
    email: z.string(),
    status: z.string(),
  })
);

export const SymptomCheckerInputSchema = z.object({
  symptoms: z.string().describe('A comma separated list of symptoms the patient is experiencing.'),
  age: z.number().describe('The age of the patient in years.'),
  gender: z.enum(['male', 'female', 'other']).describe('The gender of the patient.'),
});
export type SymptomCheckerInput = z.infer<typeof SymptomCheckerInputSchema>;

export const SymptomCheckerOutputSchema = z.object({
  possibleConditions: z.string().describe('A list of possible medical conditions the patient may have.'),
  advice: z.string().describe('General advice for the patient based on their symptoms.'),
  recommendedSpecialty: z.string().describe("The recommended medical specialty based on the symptoms (e.g. 'Cardiologist', 'Dermatologist')."),
  recommendedDoctors: GetDoctorsOutputSchema.optional().describe('A list of recommended doctors.'),
});
export type SymptomCheckerOutput = z.infer<typeof SymptomCheckerOutputSchema>;
