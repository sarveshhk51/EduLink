import React, { useRef, useState } from 'react';
import { Upload, X, FileText, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface FileUploadProps {
  onFileUploaded: (url: string) => void;
  currentFile?: string | null;
  onRemove?: () => void;
}

const ALLOWED_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // docx
  'application/vnd.openxmlformats-officedocument.presentationml.presentation', // pptx
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // xlsx
  'application/vnd.ms-excel', // xls
];

const ALLOWED_EXTENSIONS = ['.pdf', '.docx', '.pptx', '.xlsx', '.xls'];

export const FileUpload: React.FC<FileUploadProps> = ({ onFileUploaded, currentFile, onRemove }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  const validateFile = (file: File): boolean => {
    const extension = '.' + file.name.split('.').pop()?.toLowerCase();
    
    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      toast({
        title: 'Invalid file type',
        description: `Only PDF, DOCX, PPTX, and XLSX files are allowed.`,
        variant: 'destructive',
      });
      return false;
    }

    // Check file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: 'File too large',
        description: 'Maximum file size is 10MB.',
        variant: 'destructive',
      });
      return false;
    }

    return true;
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (!validateFile(file)) {
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    setUploading(true);
    setFileName(file.name);

    try {
      const fileExt = file.name.split('.').pop();
      const filePath = `${user.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('notes')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('notes')
        .getPublicUrl(filePath);

      onFileUploaded(publicUrl);
      toast({
        title: 'File uploaded',
        description: 'Your notes have been attached successfully.',
      });
    } catch (error: any) {
      console.error('Upload error:', error);
      toast({
        title: 'Upload failed',
        description: error.message || 'Failed to upload file. Please try again.',
        variant: 'destructive',
      });
      setFileName(null);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleRemove = () => {
    setFileName(null);
    onRemove?.();
  };

  const getDisplayName = () => {
    if (fileName) return fileName;
    if (currentFile) {
      const parts = currentFile.split('/');
      return parts[parts.length - 1];
    }
    return null;
  };

  const displayName = getDisplayName();

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.docx,.pptx,.xlsx,.xls"
        onChange={handleFileChange}
        className="hidden"
        disabled={uploading}
      />

      {displayName || currentFile ? (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-800/50 border border-slate-700">
          <FileText className="w-5 h-5 text-amber-400 flex-shrink-0" />
          <span className="flex-1 text-sm text-white truncate">{displayName}</span>
          <button
            type="button"
            onClick={handleRemove}
            className="p-1 rounded-full hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="w-full flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-slate-600 hover:border-amber-500/50 bg-slate-800/30 hover:bg-slate-800/50 text-slate-400 hover:text-amber-400 transition-all"
        >
          {uploading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="text-sm">Uploading...</span>
            </>
          ) : (
            <>
              <Upload className="w-5 h-5" />
              <span className="text-sm">Attach notes (PDF, DOCX, PPTX, XLSX)</span>
            </>
          )}
        </button>
      )}
    </div>
  );
};
