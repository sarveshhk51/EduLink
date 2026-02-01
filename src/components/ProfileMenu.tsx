import { useState, useEffect } from "react";
import { User, Upload, CreditCard, LogOut, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { IDCardUpload } from "./IDCardUpload";

interface ProfileMenuProps {
  onViewIDCard: () => void;
  onSignOut: () => void;
}

export const ProfileMenu = ({ onViewIDCard, onSignOut }: ProfileMenuProps) => {
  const { user, isAdmin } = useAuth();
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [hasIDCard, setHasIDCard] = useState(false);
  const [userProfile, setUserProfile] = useState<{ full_name: string | null; id_card_url: string | null } | null>(null);

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const fetchProfile = async () => {
    if (!user) return;
    
    const { data } = await supabase
      .from("profiles")
      .select("full_name, id_card_url, prn_number")
      .eq("id", user.id)
      .maybeSingle();
    
    if (data) {
      setUserProfile(data);
      setHasIDCard(!!data.id_card_url);
    }
  };

  const handleUploadSuccess = () => {
    fetchProfile();
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="relative text-slate-400 hover:text-white hover:bg-white/10"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-500/20 to-yellow-500/20 flex items-center justify-center border border-amber-500/30">
              <span className="text-amber-400 font-bold text-sm">
                {userProfile?.full_name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || "U"}
              </span>
            </div>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56 bg-slate-900 border-slate-700" align="end">
          <div className="px-3 py-2">
            <p className="text-sm font-medium text-white">
              {userProfile?.full_name || user?.email}
            </p>
            <p className="text-xs text-slate-400">{user?.email}</p>
            {isAdmin && (
              <p className="text-xs text-amber-400 flex items-center gap-1 mt-1">
                <Shield className="w-3 h-3" /> Admin
              </p>
            )}
          </div>
          <DropdownMenuSeparator className="bg-slate-700" />
          
          <DropdownMenuItem
            onClick={() => setShowUploadDialog(true)}
            className="text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <Upload className="w-4 h-4 mr-2" />
            {hasIDCard ? "Update ID Card" : "Upload ID Card"}
          </DropdownMenuItem>
          
          {hasIDCard && (
            <DropdownMenuItem
              onClick={onViewIDCard}
              className="text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
            >
              <CreditCard className="w-4 h-4 mr-2" />
              View ID Card
            </DropdownMenuItem>
          )}
          
          <DropdownMenuSeparator className="bg-slate-700" />
          
          <DropdownMenuItem
            onClick={onSignOut}
            className="text-red-400 hover:text-red-300 hover:bg-red-500/10 cursor-pointer"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Sign Out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <IDCardUpload
        isOpen={showUploadDialog}
        onClose={() => setShowUploadDialog(false)}
        onSuccess={handleUploadSuccess}
      />
    </>
  );
};
