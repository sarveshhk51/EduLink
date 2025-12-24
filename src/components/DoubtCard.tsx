import React from 'react';
import { Link } from 'react-router-dom';
import { Doubt } from '@/lib/types';
import { formatDistanceToNow } from 'date-fns';
import { MessageSquare, Clock, CheckCircle2, AlertCircle, HelpCircle, Trash2 } from 'lucide-react';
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

interface DoubtCardProps {
  doubt: Doubt;
  onDelete?: (id: string) => void;
  showSection?: boolean;
}

export const DoubtCard: React.FC<DoubtCardProps> = ({ doubt, onDelete, showSection = false }) => {
  const { user, isAdmin } = useAuth();
  const isOwner = user?.id === doubt.user_id;
  const canDelete = isOwner || isAdmin;

  const getVerificationBadge = () => {
    switch (doubt.logic_verified) {
      case 'verified':
        return (
          <Badge className="bg-success/10 text-success border-success/20 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" />
            Verified
          </Badge>
        );
      case 'rejected':
        return (
          <Badge className="bg-destructive/10 text-destructive border-destructive/20 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" />
            Needs Review
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary" className="flex items-center gap-1">
            <HelpCircle className="w-3 h-3" />
            Pending
          </Badge>
        );
    }
  };

  return (
    <div className="group relative overflow-hidden rounded-xl bg-card border border-border/50 p-5 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5 hover:border-primary/30">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex-1 min-w-0">
          <Link to={`/doubt/${doubt.id}`}>
            <h3 className="text-lg font-semibold text-foreground hover:text-primary transition-colors line-clamp-2">
              {doubt.title}
            </h3>
          </Link>
        </div>
        {getVerificationBadge()}
      </div>

      {/* Content preview */}
      <p className="text-muted-foreground text-sm mb-4 line-clamp-2">
        {doubt.content}
      </p>

      {/* Footer */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <MessageSquare className="w-4 h-4" />
            <span>{doubt.answer_count} answers</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="w-4 h-4" />
            <span>{formatDistanceToNow(new Date(doubt.created_at), { addSuffix: true })}</span>
          </div>
          {showSection && doubt.sections && (
            <Badge variant="outline" className="text-xs">
              {doubt.sections.name}
            </Badge>
          )}
        </div>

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
                <AlertDialogTitle>Delete this doubt?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. This will permanently delete the doubt and all its answers.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => onDelete(doubt.id)}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>

      {/* Posted by */}
      {doubt.profiles && (
        <div className="mt-3 pt-3 border-t border-border/50 flex items-center gap-2 text-xs text-muted-foreground">
          <div className="w-6 h-6 rounded-full gradient-primary flex items-center justify-center text-primary-foreground text-xs font-medium">
            {doubt.profiles.full_name?.charAt(0) || doubt.profiles.email.charAt(0).toUpperCase()}
          </div>
          <span>{doubt.profiles.full_name || doubt.profiles.email}</span>
        </div>
      )}
    </div>
  );
};
