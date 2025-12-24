import React from 'react';
import { Answer } from '@/lib/types';
import { formatDistanceToNow } from 'date-fns';
import { CheckCircle2, AlertCircle, Clock, Trash2, HelpCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

interface AnswerCardProps {
  answer: Answer;
  onDelete?: (id: string) => void;
}

export const AnswerCard: React.FC<AnswerCardProps> = ({ answer, onDelete }) => {
  const { user, isAdmin } = useAuth();
  const isOwner = user?.id === answer.user_id;
  const canDelete = isOwner || isAdmin;

  const getVerificationBadge = () => {
    switch (answer.is_verified) {
      case 'verified':
        return (
          <Badge className="bg-success/10 text-success border-success/20 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            Verified Answer
          </Badge>
        );
      case 'rejected':
        return (
          <Badge className="bg-destructive/10 text-destructive border-destructive/20 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" />
            Needs Improvement
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary" className="flex items-center gap-1">
            <HelpCircle className="w-3 h-3" />
            Pending Review
          </Badge>
        );
    }
  };

  return (
    <div className={`group relative overflow-hidden rounded-xl border p-5 transition-all duration-300 ${
      answer.is_verified === 'verified' 
        ? 'bg-success/5 border-success/20' 
        : 'bg-card border-border/50 hover:border-primary/30'
    }`}>
      {/* Verified indicator bar */}
      {answer.is_verified === 'verified' && (
        <div className="absolute left-0 top-0 bottom-0 w-1 gradient-success" />
      )}

      {/* Header */}
      <div className="flex items-center justify-between gap-4 mb-3">
        <div className="flex items-center gap-2">
          {answer.profiles && (
            <>
              <div className="w-8 h-8 rounded-full gradient-primary flex items-center justify-center text-primary-foreground text-sm font-medium">
                {answer.profiles.full_name?.charAt(0) || answer.profiles.email.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-medium text-foreground text-sm">
                  {answer.profiles.full_name || answer.profiles.email}
                </p>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="w-3 h-3" />
                  <span>{formatDistanceToNow(new Date(answer.created_at), { addSuffix: true })}</span>
                </div>
              </div>
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          {getVerificationBadge()}
          {canDelete && onDelete && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this answer?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete your answer.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => onDelete(answer.id)}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="prose prose-sm max-w-none text-foreground/90">
        <p className="whitespace-pre-wrap">{answer.content}</p>
      </div>
    </div>
  );
};
