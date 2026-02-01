export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export interface VoiceState {
  isListening: boolean;
  isSupported: boolean;
  error: string | null;
}
