

import type { Timestamp } from "firebase/firestore";

export type UserRole = 'patient' | 'doctor' | 'pharmacy' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string | null;
  role: UserRole;
  status?: string;
  photoURL?: string;
  specialty?: string; // Added for doctors in user list
  createdAt?: Timestamp;
}

export type DoctorStatus = 'Verified' | 'Pending' | 'Left';

export interface Doctor {
    id: string;
    name:string;
    email: string;
    specialty: string;
    location: string;
    status: DoctorStatus;
    photoURL?: string;
    role?: 'doctor';
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  time: string;
  status: 'Confirmed' | 'Pending' | 'Completed' | 'Cancelled';
  prescriptionUrl?: string;
  createdAt?: Timestamp;
}


export type Language = 'en' | 'hi' | 'pa';

export type Translations = {
  [key: string]: string | Translations;
};
