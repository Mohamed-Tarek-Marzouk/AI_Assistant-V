"use client";

import type { Goal } from "@/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useLanguage } from "@/contexts/language-context";
import { Send, UserX } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface ShareGoalDialogProps {
  isOpen: boolean;
  onClose: () => void;
  goal: Goal;
}

const getInitials = (email?: string | null) => {
    if (!email) return "?";
    return email.substring(0, 2).toUpperCase();
};

export function ShareGoalDialog({ isOpen, onClose, goal }: ShareGoalDialogProps) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [emailToInvite, setEmailToInvite] = useState("");

  const handleShare = () => {
    // In a real implementation, you would call a context function here
    // e.g., shareGoal(goal.id, emailToInvite);
    toast({
      title: t('featureComingSoonTitle', "Coming Soon!"),
      description: t('sharingFeatureWIPDesc', "Full collaboration features are under development. This is a UI preview."),
    });
    setEmailToInvite("");
  };
  
  const handleRemoveCollaborator = (email: string) => {
      toast({
      title: t('featureComingSoonTitle', "Coming Soon!"),
      description: t('sharingFeatureWIPDesc', "Full collaboration features are under development. This is a UI preview."),
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('shareGoalDialogTitle', "Share Goal")}: {goal.description}</DialogTitle>
          <DialogDescription>{t('shareGoalDialogDesc', "Invite others to view and collaborate on this goal.")}</DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
            <div>
                <Label htmlFor="share-email">{t('shareGoalDialogEmailLabel', "Invite by Email")}</Label>
                <div className="flex gap-2">
                    <Input 
                        id="share-email" 
                        type="email" 
                        placeholder="collaborator@example.com"
                        value={emailToInvite}
                        onChange={(e) => setEmailToInvite(e.target.value)}
                    />
                    <Button onClick={handleShare} aria-label={t('shareGoalDialogSendInviteAriaLabel', 'Send Invite')}>
                        <Send className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            {goal.sharedWith && goal.sharedWith.length > 0 && (
                <div>
                    <h4 className="text-sm font-medium mb-2">{t('shareGoalDialogSharedWithTitle', "Shared With")}</h4>
                    <div className="space-y-2 rounded-md border p-2 max-h-40 overflow-y-auto">
                        {goal.sharedWith.map((email) => (
                            <div key={email} className="flex items-center justify-between text-sm">
                                <div className="flex items-center gap-2">
                                    <Avatar className="h-6 w-6">
                                        <AvatarFallback className="text-xs">{getInitials(email)}</AvatarFallback>
                                    </Avatar>
                                    <span>{email}</span>
                                </div>
                                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleRemoveCollaborator(email)}>
                                    <UserX className="h-4 w-4 text-destructive" />
                                </Button>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">{t('closeBtn', "Close")}</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
