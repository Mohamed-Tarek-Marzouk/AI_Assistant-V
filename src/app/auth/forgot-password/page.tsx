
"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/language-context";
import { Loader2, KeyRound } from "lucide-react";

const forgotPasswordSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email address." }),
});

type ForgotPasswordFormInputs = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const { toast } = useToast();
  const { t } = useLanguage();
  const [isLoading, setIsLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ForgotPasswordFormInputs>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (data: ForgotPasswordFormInputs) => {
    setIsLoading(true);
    setEmailSent(false);
    try {
      await sendPasswordResetEmail(auth, data.email);
      toast({
        title: t('passwordResetSentTitle', "Password Reset Email Sent"),
        description: t('passwordResetSentDesc', `If an account exists for ${data.email}, a password reset link has been sent. Please check your inbox (and spam folder).`),
      });
      setEmailSent(true);
      reset(); // Clear the form
    } catch (error: any) {
      console.error("Forgot password error:", error);
      let errorMessage = t('passwordResetErrorDefault', "Failed to send password reset email. Please try again.");
      // Firebase often doesn't reveal if an email doesn't exist for security reasons,
      // so a generic success message is usually better even on 'auth/user-not-found'.
      // However, if you want to be specific for known errors:
      if (error.code === 'auth/user-not-found') {
         // For better UX, we show the same success message to prevent account enumeration.
         // The toast above already handles this.
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = t('passwordResetErrorInvalidEmail', "The email address is not valid.");
      }
      // If it wasn't user-not-found, and emailSent is false, show error toast
      if(error.code !== 'auth/user-not-found') {
        toast({
            variant: "destructive",
            title: t('passwordResetErrorTitle', "Error"),
            description: errorMessage,
        });
      } else {
        // Still set emailSent true for user-not-found for security (no account enumeration)
        setEmailSent(true); 
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="text-2xl font-headline">{t('forgotPasswordTitle', "Forgot Password?")}</CardTitle>
        <CardDescription>
          {t('forgotPasswordDescription', "Enter your email address below and we'll send you a link to reset your password.")}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!emailSent ? (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">{t('emailLabel', "Email")}</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                {...register("email")}
                autoComplete="email"
              />
              {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
            </div>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
              <KeyRound className="me-2 h-4 w-4" />
              {t('sendResetLinkButton', "Send Reset Link")}
            </Button>
          </form>
        ) : (
          <div className="text-center space-y-3 p-4 bg-green-50 dark:bg-green-900/20 rounded-md border border-green-200 dark:border-green-700">
            <KeyRound className="mx-auto h-10 w-10 text-green-600 dark:text-green-500" />
            <h3 className="text-lg font-medium text-green-700 dark:text-green-400">{t('passwordResetEmailSent', "Reset Email Sent!")}</h3>
            <p className="text-sm text-muted-foreground">
              {t('passwordResetCheckInbox', "Please check your email inbox (and spam folder) for instructions on how to reset your password.")}
            </p>
          </div>
        )}
      </CardContent>
      <CardFooter className="text-center text-sm">
        <Link href="/auth/login" className="underline">
          {t('backToLoginLink', "Back to Login")}
        </Link>
      </CardFooter>
    </Card>
  );
}
