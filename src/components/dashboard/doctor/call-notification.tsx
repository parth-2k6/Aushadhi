"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Phone, X } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";

export function CallNotification() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      //setShow(true);
    }, 5000); // Show notification after 5 seconds

    return () => clearTimeout(timer);
  }, []);

  if (!show) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 w-full max-w-sm animate-in slide-in-from-bottom-10">
      <Alert className="bg-card shadow-lg">
        <div className="flex items-start justify-between">
          <div>
            <AlertTitle className="font-headline flex items-center gap-2">
              <Phone className="h-5 w-5 text-primary animate-pulse" />
              Incoming Video Call
            </AlertTitle>
            <AlertDescription className="mt-2">
              <div className="flex items-center gap-3">
                <Avatar>
                  <AvatarImage src="https://picsum.photos/seed/pat1/100/100" />
                  <AvatarFallback>RK</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold">Ravi Kumar</p>
                  <p className="text-xs text-muted-foreground">Is calling you now...</p>
                </div>
              </div>
            </AlertDescription>
            <div className="mt-4 flex gap-2">
              <Button asChild size="sm">
                <Link href="/video-call/1">Answer</Link>
              </Button>
              <Button variant="outline" size="sm" onClick={() => setShow(false)}>
                Decline
              </Button>
            </div>
          </div>
          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setShow(false)}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </Alert>
    </div>
  );
}
