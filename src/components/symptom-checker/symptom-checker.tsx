
"use client";

import { useFormState, useFormStatus } from 'react-dom';
import { checkSymptoms } from '@/app/symptom-checker/actions';
import { useApp } from '@/hooks/use-app';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, AlertCircle, Sparkles, Stethoscope, User, MapPin } from 'lucide-react';
import { Doctor } from '@/lib/types';
import { DoctorBookingDialog } from './doctor-booking-dialog';
import { useState } from 'react';

function SubmitButton() {
  const { pending } = useFormStatus();
  const { t } = useApp();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          {t('symptomChecker.loading')}
        </>
      ) : (
        <>
        <Stethoscope className="mr-2 h-4 w-4" />
        {t('symptomChecker.submitButton')}
        </>
      )}
    </Button>
  );
}

export function SymptomChecker() {
  const [state, formAction] = useFormState(checkSymptoms, {});
  const { t, user } = useApp();
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);

  return (
    <div className="mx-auto max-w-4xl mt-6">
      <Card>
        <form action={formAction}>
           {user && <input type="hidden" name="patientId" value={user.id} />}
          <CardHeader>
            <CardTitle className="font-headline text-2xl flex items-center gap-2">
              <Sparkles className="text-primary" />
              {t('symptomChecker.title')}
            </CardTitle>
            <CardDescription>{t('symptomChecker.description')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="symptoms">{t('symptomChecker.symptomsLabel')}</Label>
              <Textarea
                id="symptoms"
                name="symptoms"
                placeholder={t('symptomChecker.symptomsPlaceholder')}
                required
                rows={4}
                defaultValue={state.fields?.symptoms}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="age">{t('symptomChecker.ageLabel')}</Label>
                <Input
                  id="age"
                  name="age"
                  type="number"
                  required
                  min="0"
                  max="120"
                  defaultValue={state.fields?.age ?? 30}
                />
              </div>
              <div className="space-y-2">
                <Label>{t('symptomChecker.genderLabel')}</Label>
                <RadioGroup name="gender" defaultValue={state.fields?.gender ?? "male"} className="flex items-center space-x-4 pt-2">
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="male" id="male" />
                    <Label htmlFor="male">{t('symptomChecker.genderMale')}</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="female" id="female" />
                    <Label htmlFor="female">{t('symptomChecker.genderFemale')}</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="other" id="other" />
                    <Label htmlFor="other">{t('symptomChecker.genderOther')}</Label>
                  </div>
                </RadioGroup>
              </div>
            </div>
          </CardContent>
          <CardFooter>
            <SubmitButton />
          </CardFooter>
        </form>
      </Card>

      {state.error && (
        <Alert variant="destructive" className="mt-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}

      {state.result && (
        <Card className="mt-6 animate-in fade-in-50">
          <CardHeader>
            <CardTitle className="font-headline text-xl">{t('symptomChecker.resultsTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h3 className="font-semibold text-lg">{t('symptomChecker.possibleConditions')}</h3>
              <p className="text-muted-foreground">{state.result.possibleConditions}</p>
            </div>
            <div>
              <h3 className="font-semibold text-lg">{t('symptomChecker.advice')}</h3>
              <p className="text-muted-foreground">{state.result.advice}</p>
            </div>
             {state.result.recommendedDoctors && state.result.recommendedDoctors.length > 0 && (
              <div>
                <h3 className="font-semibold text-lg mb-4">Recommended Doctors ({state.result.recommendedSpecialty})</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {state.result.recommendedDoctors.map((doctor) => (
                    <div key={doctor.id} className="p-4 border rounded-lg flex flex-col justify-between">
                      <div>
                        <p className="font-bold flex items-center gap-2"><User size={16}/> {doctor.name}</p>
                        <p className="text-sm text-muted-foreground flex items-center gap-2"><Stethoscope size={16}/> {doctor.specialty}</p>
                        <p className="text-sm text-muted-foreground flex items-center gap-2"><MapPin size={16}/> {doctor.location}</p>
                      </div>
                      <Button className="mt-4 w-full" onClick={() => setSelectedDoctor(doctor)} disabled={!user}>
                        Book Appointment
                      </Button>
                    </div>
                  ))}
                </div>
                 {!user && <p className="text-sm text-center mt-4 text-muted-foreground">Please log in to book an appointment.</p>}
              </div>
            )}
             {state.result.recommendedDoctors && state.result.recommendedDoctors.length === 0 && (
                <div>
                     <h3 className="font-semibold text-lg mb-2">Recommended Doctors ({state.result.recommendedSpecialty})</h3>
                     <p className="text-muted-foreground">No doctors found matching the recommended specialty. Please check back later or contact us.</p>
                </div>
             )}
          </CardContent>
        </Card>
      )}
       {selectedDoctor && user && (
        <DoctorBookingDialog
          doctor={selectedDoctor}
          patient={user}
          isOpen={!!selectedDoctor}
          onClose={() => setSelectedDoctor(null)}
        />
      )}
    </div>
  );
}
