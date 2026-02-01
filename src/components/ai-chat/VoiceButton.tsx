import { cn } from "@/lib/utils";
import { Mic, MicOff, Square } from "lucide-react";
import { Button } from "@/components/ui/button";

interface VoiceButtonProps {
  isListening: boolean;
  isSupported: boolean;
  onStart: () => void;
  onStop: () => void;
  disabled?: boolean;
}

export function VoiceButton({ isListening, isSupported, onStart, onStop, disabled }: VoiceButtonProps) {
  if (!isSupported) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="text-muted-foreground cursor-not-allowed"
        disabled
        title="Voice input not supported in this browser"
      >
        <MicOff className="w-5 h-5" />
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn(
        "relative transition-all duration-200",
        isListening && "text-destructive"
      )}
      onClick={isListening ? onStop : onStart}
      disabled={disabled}
      title={isListening ? "Stop listening" : "Start voice input"}
    >
      {isListening ? (
        <>
          {/* Pulsing animation when listening */}
          <span className="absolute inset-0 rounded-full bg-destructive/20 animate-ping" />
          <Square className="w-4 h-4 relative z-10" />
        </>
      ) : (
        <Mic className="w-5 h-5" />
      )}
    </Button>
  );
}
