
"use client";

import { useApp } from '@/hooks/use-app';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { UserRole } from '@/lib/types';
import { Stethoscope } from 'lucide-react';
import { useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { AlertCircle } from 'lucide-react';

export function LoginForm() {
  const { login, signup, t } = useApp();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const role: UserRole = 'patient';

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    const formData = new FormData(event.currentTarget);
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;

    if (email && password) {
      try {
        if (isSignUp) {
          // All public signups are for patients. Other roles are created by admin.
          await signup(email, password, 'patient');
        } else {
            // Login will now check against all user types.
          await login(email, password); 
        }
      } catch (err) {
        setError((err as Error).message || "An unknown error occurred.");
      }
    }
    setIsLoading(false);
  };

  return (
    <Card className="w-full max-w-sm z-10">
      <form onSubmit={handleSubmit}>
        <CardHeader className="text-center">
            <div className="flex justify-center items-center mb-4">
                <Stethoscope className="h-10 w-10 text-primary" />
            </div>
          <CardTitle className="text-2xl font-headline">{isSignUp ? 'Create an Account' : t('login.title')}</CardTitle>
          <CardDescription>
            {isSignUp ? 'Fill in the details to get started.' : 'Enter your credentials to access your account.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>{isSignUp ? 'Sign Up Failed' : 'Login Failed'}</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div className="grid gap-2">
            <Label htmlFor="email">{t('login.emailLabel')}</Label>
            <Input name="email" id="email" type="email" placeholder={t('login.emailPlaceholder')} required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">{t('login.passwordLabel')}</Label>
            <Input name="password" id="password" type="password" required />
          </div>
        </CardContent>
        <CardFooter className="flex-col gap-4">
          <Button className="w-full" type="submit" disabled={isLoading}>
            {isLoading ? (isSignUp ? "Creating Account..." : "Logging in...") : (isSignUp ? "Sign Up" : t('login.loginButton'))}
          </Button>
          <Button variant="link" size="sm" type="button" onClick={() => setIsSignUp(!isSignUp)} className="text-center text-muted-foreground">
            {isSignUp ? 'Already have an account? Login' : "Don't have an account? Sign Up"}
           </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
