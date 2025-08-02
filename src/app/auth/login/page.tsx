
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
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/language-context";
import { useAuth } from "@/contexts/auth-context"; // Import useAuth
import { Loader2, Chrome } from "lucide-react"; // Added Chrome icon as a proxy for Google
import { FirebaseError } from "firebase/app"; // Import FirebaseError

const loginSchema = z.object({
  email: z.string().email({ message: "Invalid email address." }),
  password: z.string().min(6, { message: "Password must be at least 6 characters." }),
});

type LoginFormInputs = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { t } = useLanguage();
  const { signInWithGoogle } = useAuth(); // Get signInWithGoogle from context
  const [isLoadingEmail, setIsLoadingEmail] = useState(false);
  const [isLoadingGoogle, setIsLoadingGoogle] = useState(false);


  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormInputs>({
    resolver: zodResolver(loginSchema),
  });

  const onEmailSubmit = async (data: LoginFormInputs) => {
    setIsLoadingEmail(true);
    try {
      await signInWithEmailAndPassword(auth, data.email, data.password);
      toast({
        title: t('loginSuccessTitle', "Login Successful!"),
        description: t('loginSuccessMessage', "Welcome back!"),
      });
      router.push("/"); 
    } catch (error) {
      let errorMessage = t('loginErrorDefault', "Failed to log in. Please check your credentials.");
      let errorTitle = t('loginErrorTitle', "Login Failed");

      if (error instanceof FirebaseError) {
        console.error("Firebase login error:", error.code, error.message);
        if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
          errorMessage = t('loginErrorInvalidCredentials', "Invalid email or password.");
        }
        // You could add more specific messages for other Firebase error codes here if needed
      } else {
        // Handle non-Firebase errors
        console.error("Non-Firebase login error:", error);
        errorMessage = t('loginErrorUnexpected', "An unexpected error occurred. Please try again.");
      }
      
      toast({
        variant: "destructive",
        title: errorTitle,
        description: errorMessage,
      });
    } finally {
      setIsLoadingEmail(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsLoadingGoogle(true);
    try {
      await signInWithGoogle();
      // Successful navigation is handled by signInWithGoogle
    } catch (error) {
      // Error handling is done within signInWithGoogle, toast will be shown there
      console.error("Google Sign-In page level error (should be handled in context):", error);
    } finally {
      setIsLoadingGoogle(false);
    }
  };

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="text-2xl font-headline">{t('loginTitle', "Login")}</CardTitle>
        <CardDescription>
          {t('loginDescription', "Enter your email below to login to your account.")}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit(onEmailSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">{t('emailLabel', "Email")}</Label>
            <Input
              id="email"
              type="email"
              placeholder="m@example.com"
              {...register("email")}
              autoComplete="email"
            />
            {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">{t('passwordLabel', "Password")}</Label>
              <Link
                href="/auth/forgot-password"
                className="text-xs text-primary hover:underline"
              >
                {t('forgotPasswordLink', "Forgot Password?")}
              </Link>
            </div>
            <Input id="password" type="password" {...register("password")} autoComplete="current-password"/>
            {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
          </div>
          <Button type="submit" className="w-full" disabled={isLoadingEmail || isLoadingGoogle}>
            {isLoadingEmail && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
            {t('loginButton', "Login with Email")}
          </Button>
        </form>
        <div className="relative my-4">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-background px-2 text-muted-foreground">
              {t('orContinueWith', 'Or continue with')}
            </span>
          </div>
        </div>
        <Button variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={isLoadingGoogle || isLoadingEmail}>
          {isLoadingGoogle ? (
            <Loader2 className="me-2 h-4 w-4 animate-spin" />
          ) : (
            <Chrome className="me-2 h-4 w-4" /> // Using Chrome icon for Google
          )}
          {t('googleSignInButton', "Sign in with Google")}
        </Button>
      </CardContent>
      <CardFooter className="text-center text-sm">
          {t('noAccountPrompt', "Don't have an account?")}{" "}
          <Link href="/auth/register" className="underline ms-1">
            {t('signUpLink', "Sign up")}
          </Link>
      </CardFooter>
    </Card>
  );
}
