// ============================================
// Workved Spaces AI Voice Assistant — Floating UI Component
// Futuristic enterprise voice command center
// ============================================
"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import {
  parseVoiceIntent,
  parseVoiceIntentWithAI,
  detectMissingAttendance,
  createVoiceSession,
  endVoiceSession,
  logVoiceCommand,
  saveContextMemory,
  type ParsedIntent,
  type SuggestedAction,
} from "@/lib/ai/voice-engine";
import { executeVoiceAction } from "@/app/actions/voice-actions";
import { usePermission } from "@/hooks/use-permission";
import {
  Mic,
  MicOff,
  X,
  Send,
  Bot,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Volume2,
  Sparkles,
  MessageSquare,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";

// ---- Types ----
interface ConversationMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: Date;
  intent?: ParsedIntent;
  action?: SuggestedAction;
  actionResult?: { success: boolean; message: string };
}

interface VoiceAssistantProps {
  userId: string;
  userRole: string;
  locationId?: string | null;
  userName?: string;
}

// ---- Audio Waveform Component ----
function AudioWaveform({ isActive }: { isActive: boolean }) {
  return (
    <div className="flex items-center gap-[3px] h-8" aria-hidden="true">
      {Array.from({ length: 16 }).map((_, i) => (
        <div
          key={i}
          className={`w-[3px] rounded-full transition-all duration-150 ${
            isActive
              ? "bg-gradient-to-t from-cyan-400 to-violet-400 animate-pulse"
              : "bg-white/20"
          }`}
          style={{
            height: isActive
              ? `${Math.random() * 24 + 8}px`
              : "4px",
            animationDelay: `${i * 60}ms`,
            animationDuration: `${400 + Math.random() * 300}ms`,
          }}
        />
      ))}
    </div>
  );
}

// ---- Intent Badge ----
function IntentBadge({ intent, confidence }: { intent: string; confidence: number }) {
  const colorMap: Record<string, string> = {
    task_update: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
    task_create: "bg-blue-500/20 text-blue-300 border-blue-500/30",
    task_assign: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
    attendance_checkin: "bg-green-500/20 text-green-300 border-green-500/30",
    attendance_checkout: "bg-amber-500/20 text-amber-300 border-amber-500/30",
    attendance_correction: "bg-orange-500/20 text-orange-300 border-orange-500/30",
    report_generate: "bg-purple-500/20 text-purple-300 border-purple-500/30",
    escalation_create: "bg-red-500/20 text-red-300 border-red-500/30",
    analytics_query: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
    greeting: "bg-pink-500/20 text-pink-300 border-pink-500/30",
  };
  const color = colorMap[intent] || "bg-slate-500/20 text-slate-300 border-slate-500/30";
  const label = intent.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${color}`}>
      <Sparkles className="w-3 h-3" />
      {label}
      <span className="opacity-60">{Math.round(confidence * 100)}%</span>
    </span>
  );
}

// ---- Main Component ----
export default function VoiceAssistant({ userId, userRole, locationId, userName }: VoiceAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [pendingAction, setPendingAction] = useState<{ action: SuggestedAction; messageId: string } | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [commandCount, setCommandCount] = useState(0);
  const [actionCount, setActionCount] = useState(0);
  const [textInput, setTextInput] = useState("");
  const [waveformKey, setWaveformKey] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [language, setLanguage] = useState("en-IN");
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Blocked roles
  const blockedRoles = ["client", "main_admin"];
  const isBlocked = blockedRoles.includes(userRole);

  const {
    isListening,
    isSupported,
    transcript,
    interimTranscript,
    confidence,
    error: speechError,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechRecognition({
    language,
    onEnd: (finalTranscript) => {
      if (finalTranscript.trim()) {
        processVoiceInput(finalTranscript.trim());
      }
    },
  });

  // Auto-submit after silence/inactivity
  useEffect(() => {
    if (!isListening) {
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      return;
    }

    const currentText = (transcript + " " + interimTranscript).trim();
    if (!currentText) return;

    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
    }

    // Wait 1.8 seconds of silence (no transcript change) before automatically concluding the voice input
    silenceTimerRef.current = setTimeout(() => {
      if (isListening) {
        stopListening();
      }
    }, 1800);

    return () => {
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
      }
    };
  }, [transcript, interimTranscript, isListening, stopListening]);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Waveform animation refresh
  useEffect(() => {
    if (!isListening) return;
    const interval = setInterval(() => setWaveformKey((k) => k + 1), 200);
    return () => clearInterval(interval);
  }, [isListening]);

  // Initialize session
  const initSession = useCallback(async () => {
    if (sessionId) return sessionId;
    try {
      const session = await createVoiceSession(userId);
      setSessionId(session.id);

      // Check attendance on session start
      const attendancePrompt = await detectMissingAttendance(userId);
      if (attendancePrompt) {
        addMessage("assistant", attendancePrompt);
      }

      return session.id;
    } catch (e) {
      console.error("[Voice] Session init failed:", e);
      return null;
    }
  }, [userId, sessionId]);

  // Add message
  const addMessage = useCallback(
    (role: "user" | "assistant" | "system", content: string, extras?: Partial<ConversationMessage>) => {
      const msg: ConversationMessage = {
        id: crypto.randomUUID(),
        role,
        content,
        timestamp: new Date(),
        ...extras,
      };
      setMessages((prev) => [...prev, msg]);
      return msg;
    },
    []
  );

  // Process voice input
  const processVoiceInput = useCallback(
    async (input: string) => {
      if (!input.trim() || isProcessing) return;
      setIsProcessing(true);

      const sid = await initSession();
      const userMsg = addMessage("user", input);

      // Parse intent locally first using RegExp patterns
      let parsed = parseVoiceIntent(input);

      // If local regex parsing fails to understand, leverage Hack Club AI!
      if (parsed.intent === "general_question" || parsed.intent === "unknown" || parsed.confidence < 0.5) {
        try {
          const aiParsed = await parseVoiceIntentWithAI(input);
          if (aiParsed.intent !== "unknown") {
            parsed = aiParsed;
          } else {
            // Keep general guidance fallback message
            parsed = {
              intent: "general_question",
              confidence: 1.0,
              entities: {},
              followUpQuestion: undefined,
              suggestedAction: undefined
            };
          }
        } catch (aiErr) {
          console.error("Error running AI intent parsing:", aiErr);
        }
      }

      // Handle confirmations for pending actions
      if (pendingAction && parsed.intent === "confirmation") {
        addMessage("assistant", "⏳ Executing your request...");
        const result = await executeVoiceAction(
          pendingAction.action,
          userId,
          sid || "",
          locationId
        );
        setActionCount((c) => c + 1);

        addMessage("assistant", result.message, {
          actionResult: result,
        });

        if (result.followUp) {
          addMessage("assistant", result.followUp);
        }

        if (result.followUpAction) {
          setPendingAction({ action: result.followUpAction, messageId: "" });
        } else {
          setPendingAction(null);
        }
        setIsProcessing(false);
        setCommandCount((c) => c + 1);
        resetTranscript();
        return;
      }

      if (pendingAction && parsed.intent === "rejection") {
        addMessage("assistant", "❌ Action cancelled. What else can I help with?");
        setPendingAction(null);
        setIsProcessing(false);
        setCommandCount((c) => c + 1);
        resetTranscript();
        return;
      }

      // Follow-up question
      if (parsed.followUpQuestion) {
        addMessage("assistant", parsed.followUpQuestion, { intent: parsed });
        setIsProcessing(false);
        setCommandCount((c) => c + 1);
        resetTranscript();
        return;
      }

      // Build response based on intent
      let response = "";
      if (parsed.suggestedAction) {
        const action = parsed.suggestedAction;
        response = `🤖 **${action.label}**\n\n${action.description}\n\n${
          action.payload.tasks
            ? `**Detected items:**\n${action.payload.tasks.map((t: string, i: number) => `  ${i + 1}. ${t}`).join("\n")}\n\n`
            : ""
        }${action.requiresConfirmation ? '⚡ **Say "Confirm" or "Cancel" to proceed.**' : "⏳ **Executing directly...**"}`;

        const msgId = addMessage("assistant", response, { intent: parsed, action });
        if (action.requiresConfirmation) {
          setPendingAction({ action, messageId: msgId.toString() });
        } else {
          // Bypasses confirmation and executes immediately!
          const result = await executeVoiceAction(
            action,
            userId,
            sid || "",
            locationId
          );
          setActionCount((c) => c + 1);

          addMessage("assistant", result.message, {
            actionResult: result,
          });

          if (result.followUp) {
            addMessage("assistant", result.followUp);
          }

          if (result.followUpAction) {
            setPendingAction({ action: result.followUpAction, messageId: "" });
          } else {
            setPendingAction(null);
          }
        }
      } else if (parsed.intent === "greeting") {
        const hour = new Date().getHours();
        const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
        response = `${greeting}${userName ? `, ${userName}` : ""}! 👋\n\nI'm your Workved Spaces AI Assistant. I can help you with:\n\n• 📋 **Task updates** — 'I completed today's tasks...'\n• ⏰ **Attendance** — 'Check me in' or 'I arrived at 9:30 AM'\n• 📊 **Reports** — 'Generate my EOD report'\n• 🚨 **Escalations** — 'Report an urgent issue'\n\nHow can I help you today?`;
        addMessage("assistant", response, { intent: parsed });
      } else if (parsed.intent === "analytics_query") {
        response = "📊 I'll pull up the latest analytics for you. This feature connects to the Enterprise Analytics dashboard.\n\n*Navigate to Dashboard → Analytics for live metrics.*";
        addMessage("assistant", response, { intent: parsed });
      } else if (parsed.intent === "general_question") {
        response = `I understood your message. Could you be more specific? I can help with:\n\n• Task updates & creation\n• Attendance check-in/out\n• Report generation\n• Escalation management\n\nTry saying something like 'I completed fixing the printer and updating the CRM.'`;
        addMessage("assistant", response, { intent: parsed });
      } else {
        response = `I detected your intent as **${parsed.intent.replace(/_/g, " ")}** with ${Math.round(parsed.confidence * 100)}% confidence.\n\nCould you provide more details?`;
        addMessage("assistant", response, { intent: parsed });
      }

      // Log command to DB
      if (sid) {
        await logVoiceCommand(sid, userId, input, parsed, response);
      }

      setCommandCount((c) => c + 1);
      setIsProcessing(false);
      resetTranscript();
    },
    [isProcessing, userId, locationId, userName, pendingAction, initSession, addMessage, resetTranscript]
  );

  // Handle text submit
  const handleTextSubmit = () => {
    if (!textInput.trim()) return;
    processVoiceInput(textInput.trim());
    setTextInput("");
  };

  // Handle toggle
  const handleOpen = () => {
    setIsOpen(true);
    if (messages.length === 0) {
      const hour = new Date().getHours();
      const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
      addMessage(
        "assistant",
        `${greeting}${userName ? `, ${userName}` : ""}! 👋\n\nI'm your **Workved Spaces AI Voice Assistant**. Tap the microphone or type to get started.\n\nI can help with task updates, attendance, reports, and more.`
      );
    }
  };

  const handleClose = async () => {
    if (isListening) stopListening();
    if (sessionId) {
      await endVoiceSession(sessionId, commandCount, actionCount);
    }
    setIsOpen(false);
  };

  // Mic toggle
  const toggleMic = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  if (isBlocked) return null;

  // ---- Floating Button ----
  if (!isOpen) {
    return (
      <button
        onClick={handleOpen}
        className="fixed bottom-6 right-6 z-[9999] group"
        aria-label="Open AI Voice Assistant"
      >
        <div className="relative">
          {/* Pulse rings */}
          <div className="absolute inset-0 rounded-full bg-gradient-to-r from-cyan-500 to-violet-500 animate-ping opacity-20" />
          <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-cyan-500 via-violet-500 to-fuchsia-500 opacity-60 blur-sm group-hover:opacity-80 transition-opacity" />
          {/* Button */}
          <div className="relative w-14 h-14 rounded-full bg-gradient-to-br from-slate-900 to-slate-800 border border-white/10 flex items-center justify-center shadow-2xl shadow-violet-500/20 group-hover:scale-110 transition-transform">
            <Bot className="w-6 h-6 text-cyan-400 group-hover:text-white transition-colors" />
          </div>
          {/* Label */}
          <div className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-1 rounded-full bg-slate-900/90 border border-white/10 text-[10px] font-semibold text-cyan-300 opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-xl">
            AI Voice Assistant
          </div>
        </div>
      </button>
    );
  }

  // ---- Full Panel ----
  return (
    <div className="fixed inset-x-4 bottom-4 md:inset-x-auto md:bottom-6 md:right-6 z-[9999] w-auto md:w-[420px] max-h-[85vh] md:max-h-[700px] flex flex-col rounded-2xl overflow-hidden shadow-2xl shadow-black/40 border border-white/10 bg-slate-950/95 backdrop-blur-2xl animate-in slide-in-from-bottom-4 fade-in duration-300">
      {/* Header */}
      <div className="relative px-5 py-4 bg-gradient-to-r from-slate-900 via-slate-900 to-violet-950/50 border-b border-white/5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-violet-500 flex items-center justify-center">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-slate-900" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Workved Spaces AI</h3>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider">
                {isListening ? "🔴 Listening..." : isProcessing ? "⏳ Processing..." : "● Online"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[10px] text-slate-500 mr-2">{commandCount} cmd{commandCount !== 1 ? "s" : ""}</span>
            <Button size="icon" variant="ghost" className="h-7 w-7 text-slate-400 hover:text-white" onClick={handleClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Waveform */}
        {isListening && (
          <div className="mt-3 flex items-center justify-center" key={waveformKey}>
            <AudioWaveform isActive={isListening} />
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0 md:min-h-[300px] scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"} animate-in fade-in slide-in-from-bottom-2 duration-200`}
          >
            {/* Avatar */}
            {msg.role === "assistant" && (
              <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-500/20 to-violet-500/20 border border-cyan-500/20 flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              </div>
            )}

            {/* Bubble */}
            <div
              className={`max-w-[85%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                msg.role === "user"
                  ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-br-sm"
                  : "bg-slate-800/80 text-slate-200 border border-white/5 rounded-bl-sm"
              }`}
            >
              {/* Intent Badge */}
              {msg.intent && msg.role === "assistant" && (
                <div className="mb-2">
                  <IntentBadge intent={msg.intent.intent} confidence={msg.intent.confidence} />
                </div>
              )}

              {/* Message Content */}
              <div className="whitespace-pre-wrap">
                {msg.content.split("**").map((part, i) =>
                  i % 2 === 1 ? <strong key={i} className="font-semibold text-white">{part}</strong> : <span key={i}>{part}</span>
                )}
              </div>

              {/* Action Result */}
              {msg.actionResult && (
                <div className={`mt-3 flex items-center gap-2 text-xs font-medium ${msg.actionResult.success ? "text-emerald-400" : "text-red-400"}`}>
                  {msg.actionResult.success ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                  {msg.actionResult.success ? "Action executed successfully" : "Action failed"}
                </div>
              )}

              {/* Timestamp */}
              <div className={`mt-1.5 text-[10px] ${msg.role === "user" ? "text-white/40" : "text-slate-500"}`}>
                {msg.timestamp.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
              </div>
            </div>
          </div>
        ))}

        {/* Live Transcript */}
        {(transcript || interimTranscript) && isListening && (
          <div className="flex gap-3 animate-in fade-in duration-150">
            <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-violet-500/20 border border-violet-500/30 flex items-center justify-center">
              <Volume2 className="w-3.5 h-3.5 text-violet-400 animate-pulse" />
            </div>
            <div className="max-w-[85%] px-4 py-3 rounded-2xl bg-violet-500/10 border border-violet-500/20 text-sm text-violet-200 rounded-bl-sm">
              <span>{transcript}</span>
              <span className="text-violet-400/60 italic">{interimTranscript}</span>
              <div className="mt-1 flex items-center gap-2">
                <Loader2 className="w-3 h-3 animate-spin text-violet-400" />
                <span className="text-[10px] text-violet-400">Listening...</span>
              </div>
            </div>
          </div>
        )}

        {/* Processing */}
        {isProcessing && (
          <div className="flex gap-3 animate-in fade-in">
            <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-cyan-500/20 border border-cyan-500/20 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            </div>
            <div className="px-4 py-3 rounded-2xl bg-slate-800/60 border border-white/5 rounded-bl-sm">
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
                <span className="text-sm text-slate-400">Processing your request...</span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Pending Action Bar */}
      {pendingAction && (
        <div className="px-4 py-3 bg-amber-500/10 border-t border-amber-500/20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-amber-300">
            <AlertTriangle className="w-4 h-4" />
            <span className="font-medium">Action pending confirmation</span>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="ghost"
              className="h-7 text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10"
              onClick={() => processVoiceInput("Cancel")}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              className="h-7 text-xs bg-emerald-600 hover:bg-emerald-500 text-white"
              onClick={() => processVoiceInput("Confirm")}
            >
              Confirm
            </Button>
          </div>
        </div>
      )}

      {/* Input Bar */}
      <div className="px-4 py-3 bg-slate-900/80 border-t border-white/5">
        <div className="flex items-center gap-2">
          {/* Mic Button */}
          <button
            onClick={toggleMic}
            disabled={!isSupported || isProcessing}
            className={`relative flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
              isListening
                ? "bg-red-500 text-white shadow-lg shadow-red-500/30 scale-110"
                : "bg-slate-800 text-slate-400 hover:text-cyan-400 hover:bg-slate-700"
            } disabled:opacity-30`}
            aria-label={isListening ? "Stop listening" : "Start voice input"}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            {isListening && (
              <div className="absolute inset-0 rounded-xl border-2 border-red-400 animate-ping opacity-30" />
            )}
          </button>

          {/* Text Input */}
          <div className="flex-1 relative">
            <input
              ref={inputRef}
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleTextSubmit()}
              placeholder={isListening ? "Listening..." : "Type or speak a command..."}
              disabled={isListening || isProcessing}
              className="w-full h-10 px-4 rounded-xl bg-slate-800/60 border border-white/5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/30 focus:ring-1 focus:ring-cyan-500/20 disabled:opacity-50 transition-all"
            />
          </div>

          {/* Send */}
          <Button
            size="icon"
            onClick={handleTextSubmit}
            disabled={!textInput.trim() || isProcessing}
            className="flex-shrink-0 w-10 h-10 rounded-xl bg-gradient-to-r from-cyan-600 to-violet-600 hover:from-cyan-500 hover:to-violet-500 disabled:opacity-30"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>

        {/* Speech Error */}
        {speechError && (
          <p className="mt-2 text-[10px] text-red-400 flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" />
            {speechError}
          </p>
        )}

        {/* Footer */}
        <div className="mt-2 flex items-center justify-between text-[9px] text-slate-600 border-t border-white/5 pt-2">
          <span>Voice: Web Speech API • Intent: Local Parser</span>
          <span>{isSupported ? "🟢 Speech active" : "🔴 Speech unavailable"}</span>
        </div>
      </div>
    </div>
  );
}
