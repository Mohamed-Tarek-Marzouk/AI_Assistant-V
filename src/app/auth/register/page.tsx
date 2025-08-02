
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
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/language-context";
import { Loader2 } from "lucide-react";
import { FirebaseError } from "firebase/app"; // Import FirebaseError

const registerSchema = z.object({
  email: z.string().email({ message: "Invalid email address." }),
  password: z.string().min(6, { message: "Password must be at least 6 characters." }),
  confirmPassword: z.string().min(6, { message: "Password must be at least 6 characters." }),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match.",
  path: ["confirmPassword"], // path of error
});

type RegisterFormInputs = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormInputs>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data: RegisterFormInputs) => {
    setIsLoading(true);
    try {
      await createUserWithEmailAndPassword(auth, data.email, data.password);
      toast({
        title: t('registerSuccessTitle', "Account Created!"),
        description: t('registerSuccessMessage', "Your account has been successfully created. You are now logged in."),
      });
      router.push("/"); // Redirect to dashboard or home page
    } catch (error) {
      console.error("Registration error:", error);
      let errorMessage = t('registerErrorDefault', "Failed to create account. Please try again.");

      if (error instanceof FirebaseError) {
        if (error.code === 'auth/email-already-in-use') {
          errorMessage = t('registerErrorEmailInUse', "This email is already in use. Please try a different email or log in.");
        } else if (error.code === 'auth/weak-password') {
          errorMessage = t('registerErrorWeakPassword', "The password is too weak. Please use at least 6 characters.");
        } else if (error.code === 'auth/invalid-email') {
          errorMessage = t('registerErrorInvalidEmail', "The email address is not valid.");
        }
        // Add more specific Firebase error codes here if needed
      }
      
      toast({
        variant: "destructive",
        title: t('registerErrorTitle', "Registration Failed"),
        description: errorMessage,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle className="text-2xl font-headline">{t('registerTitle', "Create an account")}</CardTitle>
        <CardDescription>
          {t('registerDescription', "Enter your email and password to create your account.")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">{t('emailLabel', "Email")}</Label>
            <Input
              id="email"
              type="email"
              placeholder="name@example.com"
              {...register("email")}
              autoComplete="email"
            />
            {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">{t('passwordLabel', "Password")}</Label>
            <Input id="password" type="password" {...register("password")} autoComplete="new-password" />
            {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
          </div>
           <div className="space-y-2">
            <Label htmlFor="confirmPassword">{t('confirmPasswordLabel', "Confirm Password")}</Label>
            <Input id="confirmPassword" type="password" {...register("confirmPassword")} autoComplete="new-password" />
            {errors.confirmPassword && <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>}
          </div>
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading && <Loader2 className="me-2 h-4 w-4 animate-spin" />}
            {t('registerButton', "Create account")}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="text-center text-sm">
          {t('alreadyHaveAccountPrompt', "Already have an account?")}{" "}
          <Link href="/auth/login" className="underline ms-1">
            {t('loginLink', "Login")}
          </Link>
      </CardFooter>
    </Card>
  );
}
