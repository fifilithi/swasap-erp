import React, { useState, useRef, useEffect } from "react";
import { 
  Bot, Send, Sparkles, User, AlertTriangle, Play, HelpCircle, ArrowRight, ShieldCheck 
} from "lucide-react";

interface PriorityPeteViewProps {
  routeCards: any[];
  blooms: any[];
  currentUser: any;
  onSendChat: (message: string) => Promise<string>;
}

export function PriorityPeteView({ routeCards, blooms, currentUser, onSendChat }: PriorityPeteViewProps) {
  const [messages, setMessages] = useState<Array<{ sender: "user" | "ai"; text: string; time: string }>>([
    {
      sender: "ai",
      text: `Hello ${currentUser.name}! I am Priority Pete, your Forgeline ERP AI Operations Controller. I can analyze active route cards, compute heat-treat bottlenecks, prioritize high-priority customer jobs, and advise on EN-grade steel specifications. Ask me anything!`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim() || loading) return;

    const userMsg = {
      sender: "user" as const,
      text: textToSend,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const response = await onSendChat(textToSend);
      setMessages(prev => [...prev, {
        sender: "ai",
        text: response,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } catch (err: any) {
      setMessages(prev => [...prev, {
        sender: "ai",
        text: "Error contacting Operations Controller system: " + (err.message || "Please check your network connection."),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } finally {
      setLoading(false);
    }
  };

  const samplePrompts = [
    "Prioritize active urgent route cards",
    "Analyze metallurgy bottlenecks in forging & machining",
    "What EN8 vs EN19 steel grade should I select for heavy rail axles?",
    "Run audit check on current bloom stock allocations"
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 font-display">Priority Pete™ AI Controller</h1>
        <p className="text-slate-500 text-xs mt-0.5">Automated operations prioritizing, metallurgical specifications help, and real-time shop floor advisor.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 max-h-[72vh]">
        {/* Left Side: Prompts */}
        <div className="lg:col-span-1 bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-500" />
              Quick Actions
            </h2>
            <p className="text-slate-400 text-xs">Select any sample command to instantly generate AI advice:</p>

            <div className="space-y-2">
              {samplePrompts.map((p, idx) => (
                <button 
                  key={idx}
                  onClick={() => handleSend(p)}
                  disabled={loading}
                  className="w-full text-left p-2.5 bg-slate-50 hover:bg-slate-100 disabled:opacity-50 border border-slate-100 rounded-lg text-xs font-semibold text-slate-700 hover:text-slate-950 transition-all flex items-start gap-1.5"
                >
                  <ArrowRight className="w-3.5 h-3.5 shrink-0 mt-0.5 text-blue-500" />
                  <span>{p}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-100 text-[11px] text-slate-500 flex items-start gap-1.5 font-mono">
            <Bot className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <span>AI responses are backed by server-side Gemini 3.5 reasoning, contextualized with your active ERP data.</span>
          </div>
        </div>

        {/* Right Side: Chat Window */}
        <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[60vh] lg:h-[65vh]">
          {/* Top Bar */}
          <div className="bg-slate-50 px-5 py-3 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white">
                <Bot className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-800 uppercase tracking-wider">Priority Pete Controller</div>
                <div className="text-[10px] text-emerald-600 font-bold flex items-center gap-0.5">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                  Online - Listening to shop floor events
                </div>
              </div>
            </div>
          </div>

          {/* Messages block */}
          <div className="flex-1 p-5 overflow-y-auto space-y-4 bg-slate-50/50">
            {messages.map((msg, i) => (
              <div key={i} className={`flex gap-3 max-w-xl ${msg.sender === "user" ? "ml-auto flex-row-reverse" : ""}`}>
                {/* Icon */}
                <div className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center font-bold text-xs uppercase ${
                  msg.sender === "user" 
                    ? "bg-slate-200 text-slate-700" 
                    : "bg-blue-100 text-blue-700"
                }`}>
                  {msg.sender === "user" ? currentUser.name.slice(0, 2) : "PP"}
                </div>

                {/* Bubble */}
                <div className="space-y-1">
                  <div className={`p-3 rounded-xl text-xs shadow-sm ${
                    msg.sender === "user"
                      ? "bg-blue-600 text-white rounded-tr-none"
                      : "bg-white text-slate-800 border border-slate-100 rounded-tl-none whitespace-pre-wrap leading-relaxed"
                  }`}>
                    {msg.text}
                  </div>
                  <div className={`text-[9px] text-slate-400 font-mono ${msg.sender === "user" ? "text-right" : ""}`}>
                    {msg.time}
                  </div>
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex gap-3 max-w-xl">
                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center">
                  <Bot className="w-4 h-4 animate-spin" />
                </div>
                <div className="bg-white text-slate-500 border border-slate-100 p-3 rounded-xl rounded-tl-none text-xs shadow-sm flex items-center gap-2">
                  <span className="font-semibold">Priority Pete is thinking...</span>
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce"></span>
                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Bottom input */}
          <div className="p-4 border-t border-slate-200 bg-white">
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                handleSend(input);
              }}
              className="flex gap-2"
            >
              <input 
                type="text"
                disabled={loading}
                placeholder="Ask Pete: 'Analyze bottlenecks', 'Grade help', 'Stock report'..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 transition-all"
              />
              <button 
                type="submit"
                disabled={loading || !input.trim()}
                className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 text-white rounded-xl text-xs font-semibold flex items-center justify-center transition-colors shadow-sm shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
