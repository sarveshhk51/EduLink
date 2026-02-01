import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, X, Image, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

interface IDCardUploadProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const IDCardUpload = ({ isOpen, onClose, onSuccess }: IDCardUploadProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [prnNumber, setPrnNumber] = useState("");
  const [uploading, setUploading] = useState(false);
  const [prnError, setPrnError] = useState("");

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    // Validate file type
    const validTypes = ["image/jpeg", "image/jpg", "image/png"];
    if (!validTypes.includes(selectedFile.type)) {
      toast({
        title: "Invalid file type",
        description: "Please upload a JPG, JPEG, or PNG image.",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (max 5MB)
    if (selectedFile.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please upload an image smaller than 5MB.",
        variant: "destructive",
      });
      return;
    }

    setFile(selectedFile);
    
    // Create preview
    const reader = new FileReader();
    reader.onload = (event) => {
      setPreview(event.target?.result as string);
    };
    reader.readAsDataURL(selectedFile);
  };

  const validatePRN = (value: string): boolean => {
    // PRN is a 10-digit number
    const prnRegex = /^\d{10}$/;
    return prnRegex.test(value);
  };

  const handlePRNChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 10);
    setPrnNumber(value);
    
    if (value.length > 0 && value.length < 10) {
      setPrnError("PRN must be exactly 10 digits");
    } else if (value.length === 10 && !validatePRN(value)) {
      setPrnError("Invalid PRN format");
    } else {
      setPrnError("");
    }
  };

  const handleUpload = async () => {
    if (!user || !file || !prnNumber) return;

    if (!validatePRN(prnNumber)) {
      setPrnError("PRN must be exactly 10 digits");
      return;
    }

    setUploading(true);

    try {
      // Upload file to storage
      const fileExt = file.name.split(".").pop();
      const fileName = `${user.id}/id-card.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("id-cards")
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Get the public URL
      const { data: urlData } = supabase.storage
        .from("id-cards")
        .getPublicUrl(fileName);

      // Update profile with ID card URL and PRN
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          id_card_url: urlData.publicUrl,
          prn_number: prnNumber,
        })
        .eq("id", user.id);

      if (updateError) throw updateError;

      toast({
        title: "ID Card Uploaded",
        description: "Your student ID card has been saved successfully.",
      });

      onSuccess();
      handleClose();
    } catch (error: any) {
      console.error("Upload error:", error);
      toast({
        title: "Upload Failed",
        description: error.message || "Failed to upload ID card. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setPreview(null);
    setPrnNumber("");
    setPrnError("");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="bg-slate-900 border-slate-700 max-w-md">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Image className="w-5 h-5 text-amber-400" />
            Upload Student ID Card
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 mt-4">
          {/* PRN Input */}
          <div className="space-y-2">
            <Label htmlFor="prn" className="text-slate-300">
              PRN Number <span className="text-red-400">*</span>
            </Label>
            <Input
              id="prn"
              type="text"
              placeholder="Enter your 10-digit PRN"
              value={prnNumber}
              onChange={handlePRNChange}
              className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500"
              maxLength={10}
            />
            {prnError && (
              <p className="text-red-400 text-xs">{prnError}</p>
            )}
            <p className="text-slate-500 text-xs">
              Your unique 10-digit Permanent Registration Number assigned at admission
            </p>
          </div>

          {/* File Upload Area */}
          <div className="space-y-2">
            <Label className="text-slate-300">
              ID Card Image <span className="text-red-400">*</span>
            </Label>
            
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png"
              onChange={handleFileSelect}
              className="hidden"
            />

            <AnimatePresence mode="wait">
              {preview ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="relative rounded-xl overflow-hidden border border-white/10"
                >
                  <img
                    src={preview}
                    alt="ID Card Preview"
                    className="w-full h-48 object-cover"
                  />
                  <button
                    onClick={() => {
                      setFile(null);
                      setPreview(null);
                    }}
                    className="absolute top-2 right-2 p-1.5 bg-red-500/80 hover:bg-red-500 rounded-full text-white transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <div className="absolute bottom-2 left-2 px-2 py-1 bg-green-500/80 rounded-full text-xs text-white flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    Ready to upload
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-700 rounded-xl p-8 text-center cursor-pointer hover:border-amber-500/50 transition-colors"
                >
                  <Upload className="w-10 h-10 text-slate-500 mx-auto mb-3" />
                  <p className="text-slate-400 text-sm mb-1">
                    Click to upload your ID card
                  </p>
                  <p className="text-slate-600 text-xs">
                    JPG, JPEG, or PNG (max 5MB)
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <Button
              variant="outline"
              onClick={handleClose}
              className="flex-1 border-slate-700 text-slate-300 hover:bg-slate-800"
              disabled={uploading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleUpload}
              disabled={!file || !prnNumber || !!prnError || uploading}
              className="flex-1 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-900"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Save ID Card
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
