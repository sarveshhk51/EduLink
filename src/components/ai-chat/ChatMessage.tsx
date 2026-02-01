import { cn } from "@/lib/utils";
import { ChatMessage as ChatMessageType } from "./types";
import { Bot, User, Volume2 } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";

interface ChatMessageProps {
  message: ChatMessageType;
  onSpeak?: (text: string) => void;
  isSpeaking?: boolean;
}

export function ChatMessageComponent({ message, onSpeak, isSpeaking }: ChatMessageProps) {
  const isUser = message.role === "user";

  return (
    <div
      className={cn(
        "flex gap-2 animate-fade-in",
        isUser ? "flex-row-reverse" : "flex-row"
      )}
    >
      {/* Avatar */}
      <div
        className={cn(
          "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center",
          isUser
            ? "bg-primary text-primary-foreground"
            : "bg-accent text-accent-foreground"
        )}
      >
        {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
      </div>

      {/* Message bubble */}
      <div
        className={cn(
          "max-w-[75%] rounded-2xl px-4 py-2.5 relative group",
          isUser
            ? "bg-primary text-primary-foreground rounded-tr-sm"
            : "bg-secondary text-secondary-foreground rounded-tl-sm"
        )}
      >
        <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
          {message.content}
        </p>
        
        <div className={cn(
          "flex items-center gap-2 mt-1",
          isUser ? "justify-end" : "justify-start"
        )}>
          <span className="text-[10px] opacity-60">
            {format(message.timestamp, "HH:mm")}
          </span>
          
          {/* Speak button for assistant messages */}
          {!isUser && message.content && onSpeak && (
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                "h-5 w-5 opacity-0 group-hover:opacity-100 transition-opacity",
                isSpeaking && "opacity-100 text-primary"
              )}
              onClick={() => onSpeak(message.content)}
            >
              <Volume2 className="w-3 h-3" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
