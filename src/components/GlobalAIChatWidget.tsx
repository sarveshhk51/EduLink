import { useState, useRef, useEffect, useCallback } from "react";
import { Bot, X, Trash2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ChatMessageComponent } from "./ai-chat/ChatMessage";
import { TypingIndicator } from "./ai-chat/TypingIndicator";
import { ChatInput } from "./ai-chat/ChatInput";
import { useAIChat } from "./ai-chat/useAIChat";
import { useSpeechRecognition } from "./ai-chat/useSpeechRecognition";
import { useSpeechSynthesis } from "./ai-chat/useSpeechSynthesis";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { AIWelcomePopup } from "./AIWelcomePopup";

export function GlobalAIChatWidget() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [userName, setUserName] = useState<string>("");
  const [hasGreeted, setHasGreeted] = useState(false);
  const [hasUserChatted, setHasUserChatted] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const { messages, isLoading, error, sendMessage, clearMessages, addSystemGreeting } = useAIChat();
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

  // Check if user has chatted before (stored in localStorage)
  useEffect(() => {
    if (user) {
      const hasChatted = localStorage.getItem(`edulink_has_chatted_${user.id}`);
      setHasUserChatted(!!hasChatted);
    }
  }, [user]);

  // Fetch user name
  useEffect(() => {
    if (!user) return;
    
    const fetchUserName = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .maybeSingle();
      
      if (data?.full_name) {
        setUserName(data.full_name);
      } else {
        setUserName(user.email?.split("@")[0] || "Student");
      }
    };
    
    fetchUserName();
  }, [user]);

  // Listen for openAIChat event from navbar
  useEffect(() => {
    const handleOpenAIChat = () => {
      setIsOpen(true);
    };
    
    window.addEventListener('openAIChat', handleOpenAIChat);
    return () => window.removeEventListener('openAIChat', handleOpenAIChat);
  }, []);

  // Add personalized greeting when chat opens
  useEffect(() => {
    if (isOpen && user && userName && messages.length === 0 && !hasGreeted) {
      const greeting = `Hi ${userName}! Welcome to EduLink. I am your personal AI Assistant to help you with your studies and doubts efficiently. Let me know if you need anything!`;
      addSystemGreeting(greeting);
      setHasGreeted(true);
    }
  }, [isOpen, user, userName, messages.length, hasGreeted, addSystemGreeting]);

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
    // Mark that user has chatted - this will prevent popup on future logins
    if (user && !hasUserChatted) {
      localStorage.setItem(`edulink_has_chatted_${user.id}`, "true");
      setHasUserChatted(true);
    }
    // Include user name in the message context
    await sendMessage(content, userName);
  };

  const handleVoiceStart = () => {
    resetTranscript();
    startListening();
  };

  const handleVoiceStop = () => {
    stopListening();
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

  const handleClear = () => {
    clearMessages();
    setHasGreeted(false);
  };

  const handleOpenFromPopup = useCallback(() => {
    setIsOpen(true);
  }, []);

  return (
    <>
      {/* Welcome Popup - shows on every login until user chats */}
      {user && !hasUserChatted && <AIWelcomePopup onOpenChat={handleOpenFromPopup} />}

      {/* Floating chat button */}
      <Button
        onClick={() => setIsOpen(true)}
        className={cn(
          "fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full shadow-lg",
          "bg-gradient-to-br from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-900",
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
          "bg-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden",
          "flex flex-col transition-all duration-300",
          "h-[600px] max-h-[calc(100vh-100px)]",
          isOpen ? "scale-100 opacity-100" : "scale-95 opacity-0 pointer-events-none"
        )}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-500 to-yellow-500 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-slate-900/20 flex items-center justify-center">
              <Bot className="w-5 h-5 text-slate-900" />
            </div>
            <div>
              <h3 className="font-semibold text-sm text-slate-900">EduLink AI</h3>
              <p className="text-xs text-slate-800 flex items-center gap-1">
                <span className="w-2 h-2 bg-green-600 rounded-full" />
                Online
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-1">
            {isSpeaking && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-slate-800/80 hover:text-slate-900 hover:bg-slate-900/10"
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
                className="h-8 w-8 text-slate-800/80 hover:text-slate-900 hover:bg-slate-900/10"
                onClick={handleClear}
                title="Clear chat"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-slate-800/80 hover:text-slate-900 hover:bg-slate-900/10"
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
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-amber-500/10 flex items-center justify-center">
                  <Bot className="w-8 h-8 text-amber-400" />
                </div>
                <h4 className="font-medium text-white mb-1">Hi! I'm your AI Assistant</h4>
                <p className="text-sm text-slate-400">
                  Ask me anything about your studies or any questions you have!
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