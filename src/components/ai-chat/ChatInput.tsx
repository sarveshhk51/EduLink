import { useState, useRef, useEffect } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VoiceButton } from "./VoiceButton";
import { cn } from "@/lib/utils";

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
  voiceTranscript: string;
  isListening: boolean;
  isVoiceSupported: boolean;
  onVoiceStart: () => void;
  onVoiceStop: () => void;
  onResetTranscript: () => void;
}

export function ChatInput({
  onSend,
  disabled,
  voiceTranscript,
  isListening,
  isVoiceSupported,
  onVoiceStart,
  onVoiceStop,
  onResetTranscript,
}: ChatInputProps) {
  const [input, setInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Update input when voice transcript changes
  useEffect(() => {
    if (voiceTranscript) {
      setInput(voiceTranscript);
    }
  }, [voiceTranscript]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [input]);

  const handleSubmit = () => {
    if (!input.trim() || disabled) return;
    
    onSend(input.trim());
    setInput("");
    onResetTranscript();
    
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="border-t border-border bg-card p-3">
      <div className={cn(
        "flex items-end gap-2 bg-secondary rounded-2xl px-3 py-2 transition-all",
        isListening && "ring-2 ring-destructive/50"
      )}>
        <VoiceButton
          isListening={isListening}
          isSupported={isVoiceSupported}
          onStart={onVoiceStart}
          onStop={onVoiceStop}
          disabled={disabled}
        />
        
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isListening ? "Listening..." : "Type a message..."}
          disabled={disabled}
          className={cn(
            "flex-1 bg-transparent border-none outline-none resize-none text-sm",
            "placeholder:text-muted-foreground min-h-[24px] max-h-[120px]",
            "py-1"
          )}
          rows={1}
        />
        
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={handleSubmit}
          disabled={!input.trim() || disabled}
          className={cn(
            "text-muted-foreground transition-colors",
            input.trim() && !disabled && "text-primary hover:text-primary"
          )}
        >
          <Send className="w-5 h-5" />
        </Button>
      </div>
      
      {isListening && (
        <p className="text-xs text-muted-foreground mt-2 text-center animate-pulse">
          🎤 Listening... Speak now
        </p>
      )}
    </div>
  );
}
