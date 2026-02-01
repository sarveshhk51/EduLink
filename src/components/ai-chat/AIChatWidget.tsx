import { useState, useRef, useEffect } from "react";
import { Bot, X, Minimize2, Trash2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ChatMessageComponent } from "./ChatMessage";
import { TypingIndicator } from "./TypingIndicator";
import { ChatInput } from "./ChatInput";
import { useAIChat } from "./useAIChat";
import { useSpeechRecognition } from "./useSpeechRecognition";
import { useSpeechSynthesis } from "./useSpeechSynthesis";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export function AIChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const { messages, isLoading, error, sendMessage, clearMessages } = useAIChat();
  const { 
    isListening, 
    isSupported: isVoiceSupported, 
    error: voiceError,
    transcript,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechRecognition();
  const { isSpeaking, speak, stop: stopSpeaking } = useSpeechSynthesis();

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  // Show voice error toast
  useEffect(() => {
    if (voiceError) {
      toast({
        variant: "destructive",
        title: "Voice Error",
        description: voiceError,
      });
    }
  }, [voiceError, toast]);

  const handleSend = async (content: string) => {
    stopListening();
    const response = await sendMessage(content);
    
    // Optionally speak the response (can be enabled by user)
    // if (response) speak(response);
  };

  const handleVoiceStart = () => {
    resetTranscript();
    startListening();
  };

  const handleVoiceStop = () => {
    stopListening();
    // Auto-send after stopping if there's a transcript
    if (transcript.trim()) {
      setTimeout(() => {
        handleSend(transcript.trim());
      }, 500);
    }
  };

  const handleSpeak = (text: string) => {
    if (isSpeaking) {
      stopSpeaking();
    } else {
      speak(text);
    }
  };

  return (
    <>
      {/* Floating chat button */}
      <Button
        onClick={() => setIsOpen(true)}
        className={cn(
          "fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full shadow-lg",
          "bg-primary hover:bg-primary/90 text-primary-foreground",
          "transition-all duration-300 hover:scale-110",
          isOpen && "scale-0 opacity-0"
        )}
      >
        <Bot className="w-6 h-6" />
      </Button>

      {/* Chat window */}
      <div
        className={cn(
          "fixed bottom-6 right-6 z-50 w-[380px] max-w-[calc(100vw-48px)]",
          "bg-card border border-border rounded-2xl shadow-2xl overflow-hidden",
          "flex flex-col transition-all duration-300",
          "h-[600px] max-h-[calc(100vh-100px)]",
          isOpen ? "scale-100 opacity-100" : "scale-95 opacity-0 pointer-events-none"
        )}
      >
        {/* Header */}
        <div className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary-foreground/20 flex items-center justify-center">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-sm">EduLink AI</h3>
            <p className="text-xs opacity-80 flex items-center gap-1">
                <span className="w-2 h-2 bg-success rounded-full" />
                Online
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-1">
            {isSpeaking && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-primary-foreground/80 hover:text-primary-foreground hover:bg-primary-foreground/10"
                onClick={stopSpeaking}
                title="Stop speaking"
              >
                <VolumeX className="w-4 h-4" />
              </Button>
            )}
            {messages.length > 0 && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-primary-foreground/80 hover:text-primary-foreground hover:bg-primary-foreground/10"
                onClick={clearMessages}
                title="Clear chat"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-primary-foreground/80 hover:text-primary-foreground hover:bg-primary-foreground/10"
              onClick={() => setIsOpen(false)}
              title="Close"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 p-4" ref={scrollRef}>
          <div className="space-y-4">
            {messages.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
                  <Bot className="w-8 h-8 text-primary" />
                </div>
                <h4 className="font-medium text-foreground mb-1">Hi! I'm your AI Assistant</h4>
                <p className="text-sm text-muted-foreground">
                  Ask me anything about EduLink or any questions you have!
                </p>
              </div>
            ) : (
              messages.map((message) => (
                <ChatMessageComponent
                  key={message.id}
                  message={message}
                  onSpeak={handleSpeak}
                  isSpeaking={isSpeaking}
                />
              ))
            )}
            
            {isLoading && messages[messages.length - 1]?.role === "user" && (
              <TypingIndicator />
            )}
          </div>
        </ScrollArea>

        {/* Input */}
        <ChatInput
          onSend={handleSend}
          disabled={isLoading}
          voiceTranscript={transcript}
          isListening={isListening}
          isVoiceSupported={isVoiceSupported}
          onVoiceStart={handleVoiceStart}
          onVoiceStop={handleVoiceStop}
          onResetTranscript={resetTranscript}
        />
      </div>
    </>
  );
}
