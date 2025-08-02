
"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import { useAuth } from "@/contexts/auth-context";
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from "firebase/auth";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/language-context";
import { Loader2, KeyRound } from "lucide-react";
import { FirebaseError } from "firebase/app";

interface ChangePasswordDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

const getChangePasswordSchema = (t: Function) => z.object({
  currentPassword: z.string().min(1, { message: t('changePasswordValidationCurrentRequired', "Current password is required.") }),
  newPassword: z.string().min(6, { message: t('changePasswordValidationNewMinLength', "New password must be at least 6 characters.") }),
  confirmNewPassword: z.string().min(6, { message: t('changePasswordValidationConfirmMinLength', "Confirm new password must be at least 6 characters.") }),
}).refine((data) => data.newPassword === data.confirmNewPassword, {
  message: t('changePasswordValidationMismatch', "New passwords don't match."),
  path: ["confirmNewPassword"],
});

type ChangePasswordFormData = z.infer<ReturnType<typeof getChangePasswordSchema>>;

export function ChangePasswordDialog({ isOpen, onClose }: ChangePasswordDialogProps) {
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const changePasswordSchema = getChangePasswordSchema(t);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
  });

  const handleFormSubmit = async (data: ChangePasswordFormData) => {
    if (!currentUser || !currentUser.email) {
      toast({
        variant: "destructive",
        title: t('authErrorTitle', "Authentication Error"),
        description: t('changePasswordErrorNotLoggedIn', "You must be logged in to change your password."),
      });
      return;
    }

    setIsSubmitting(true);
    try {
      // Re-authenticate user
      const credential = EmailAuthProvider.credential(currentUser.email, data.currentPassword);
      await reauthenticateWithCredential(currentUser, credential);

      // Update password
      await updatePassword(currentUser, data.newPassword);

      toast({
        title: t('changePasswordSuccessTitle', "Password Updated"),
        description: t('changePasswordSuccessDesc', "Your password has been changed successfully."),
      });
      reset();
      onClose();
    } catch (error: any) {
      console.error("Change password error:", error);
      let errorTitle = t('changePasswordErrorTitle', "Error Changing Password");
      let errorMessage = t('changePasswordErrorDefault', "Failed to change password. Please try again.");

      if (error instanceof FirebaseError) {
        if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
          errorMessage = t('changePasswordErrorWrongCurrent', "Incorrect current password. Please try again.");
        } else if (error.code === 'auth/weak-password') {
          errorMessage = t('changePasswordErrorWeakNew', "The new password is too weak. Please choose a stronger password.");
        } else if (error.code === 'auth/requires-recent-login') {
          errorMessage = t('changePasswordErrorRequiresRecentLogin', "This operation is sensitive and requires recent authentication. Please log out and log back in before attempting to change your password.");
          errorTitle = t('authErrorTitle', "Authentication Required");
        }
      }
      
      toast({
        variant: "destructive",
        title: errorTitle,
        description: errorMessage,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) { reset(); onClose(); }}}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-headline flex items-center gap-2">
            <KeyRound /> {t('changePasswordDialogTitle', "Change Your Password")}
          </DialogTitle>
          <DialogDescription>
            {t('changePasswordDialogDesc', "Enter your current password and a new password below.")}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4 py-4">
          <div>
            <Label htmlFor="currentPassword">{t('changePasswordCurrentLabel', "Current Password")}</Label>
            <Input
              id="currentPassword"
              type="password"
              autoComplete="current-password"
              {...register("currentPassword")}
            />
            {errors.currentPassword && <p className="text-sm text-destructive mt-1">{errors.currentPassword.message}</p>}
          </div>
          <div>
            <Label htmlFor="newPassword">{t('changePasswordNewLabel', "New Password")}</Label>
            <Input
              id="newPassword"
              type="password"
              autoComplete="new-password"
              {...register("newPassword")}
            />
            {errors.newPassword && <p className="text-sm text-destructive mt-1">{errors.newPassword.message}</p>}
          </div>
          <div>
            <Label htmlFor="confirmNewPassword">{t('changePasswordConfirmLabel', "Confirm New Password")}</Label>
            <Input
              id="confirmNewPassword"
              type="password"
              autoComplete="new-password"
              {...register("confirmNewPassword")}
            />
            {errors.confirmNewPassword && <p className="text-sm text-destructive mt-1">{errors.confirmNewPassword.message}</p>}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={isSubmitting}>{t('cancelBtn', "Cancel")}</Button>
            </DialogClose>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="me-2 h-4 w-4 animate-spin" />
                  {t('updatingButtonText', "Updating...")}
                </>
              ) : (
                t('changePasswordUpdateButton', "Update Password")
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
