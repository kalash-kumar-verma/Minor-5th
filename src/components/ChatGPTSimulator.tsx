import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  Send,
  Mic,
  Sparkles,
  CornerDownLeft,
  X,
  Maximize2,
  Minimize2,
  HelpCircle,
  ExternalLink,
  Laptop,
  Check,
  RotateCcw
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  time: string;
}

interface ChatGPTSimulatorProps {
  isOpen: boolean;
  onClose: () => void;
  onTriggerGlobalPrompt: (targetName: string) => void;
  insertedTextFromPrompt?: string | null;
  onOpenWindowsModal?: () => void;
  shortcutLabel: string;
}

export const ChatGPTSimulator: React.FC<ChatGPTSimulatorProps> = ({
  isOpen,
  onClose,
  onTriggerGlobalPrompt,
  insertedTextFromPrompt,
  onOpenWindowsModal,
  shortcutLabel,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      sender: 'ai',
      text: 'Hello! I am your ChatGPT prompt sandbox. Click into the message box below, then press your shortcut or the microphone button to test the Global Voice Prompt!',
      time: 'Just now',
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isSimulatingResponse, setIsSimulatingResponse] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // When text is inserted by the Global Voice Prompt, inject it directly into the input!
  useEffect(() => {
    if (insertedTextFromPrompt) {
      setInputValue((prev) => (prev ? `${prev} ${insertedTextFromPrompt}` : insertedTextFromPrompt));
      if (inputRef.current) {
        inputRef.current.focus();
      }
    }
  }, [insertedTextFromPrompt]);

  if (!isOpen) return null;

  const handleSend = () => {
    const text = inputValue.trim();
    if (!text || isSimulatingResponse) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsSimulatingResponse(true);

    // Simulate ChatGPT response
    setTimeout(() => {
      const aiReply: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: `Voice prompt received: "${text}"! The Global Prompt successfully typed your spoken words into the active input field.`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, aiReply]);
      setIsSimulatingResponse(false);
    }, 900);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTriggerVoice = () => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
    onTriggerGlobalPrompt('ChatGPT Input');
  };

  return (
    <div
      className={`fixed z-40 bg-[#0f1422] border border-slate-750 rounded-2xl shadow-2xl transition-all duration-200 flex flex-col ${
        isMinimized
          ? 'bottom-12 right-6 w-72 h-11'
          : 'bottom-12 right-6 w-[94vw] sm:w-[460px] md:w-[500px] h-[520px] max-h-[82vh]'
      }`}
    >
      {/* Header */}
      <div className="h-11 px-3.5 border-b border-slate-800 bg-[#13192b] rounded-t-2xl flex items-center justify-between select-none">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Bot className="w-3.5 h-3.5" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-semibold text-slate-100 text-xs">
              ChatGPT Prompt Sandbox
            </span>
            <span className="text-[10px] text-emerald-400 font-medium">
              Interactive Test Arena
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => setIsMinimized(!isMinimized)}
            className="p-1 text-slate-400 hover:text-white rounded hover:bg-slate-800 transition-colors"
            title={isMinimized ? 'Expand' : 'Minimize'}
          >
            {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-rose-400 rounded hover:bg-slate-800 transition-colors"
            title="Close Sandbox"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          {/* Why shortcuts work inside vs outside explanation */}
          <div className="bg-[#172036]/70 border-b border-slate-800/80 p-2.5 px-3 flex flex-col gap-1 text-[11px]">
            <div className="flex items-center justify-between text-indigo-300 font-medium">
              <span className="flex items-center gap-1.5">
                <Laptop className="w-3.5 h-3.5 text-indigo-400" />
                Browser Sandbox Notice
              </span>
              {onOpenWindowsModal && (
                <button
                  onClick={onOpenWindowsModal}
                  className="text-[10px] text-blue-400 hover:text-blue-300 underline font-normal flex items-center gap-0.5"
                >
                  Need Windows PC App?
                </button>
              )}
            </div>
            <p className="text-[10px] text-slate-400 leading-relaxed">
              Standard web browsers block web pages from detecting keystrokes when you are on other websites. Use this box to test the <b>Global Prompt ({shortcutLabel})</b> right here in the web app!
            </p>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#0a0d16]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender === 'ai' && (
                  <div className="w-6 h-6 rounded-md bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0 text-xs mt-0.5">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                )}
                <div
                  className={`p-2.5 rounded-xl text-xs max-w-[85%] leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-blue-600 text-white rounded-br-none shadow-sm'
                      : 'bg-[#151c2c] border border-slate-800 text-slate-200 rounded-bl-none'
                  }`}
                >
                  <p>{msg.text}</p>
                  <span className="block text-[9px] opacity-50 mt-1 text-right">
                    {msg.time}
                  </span>
                </div>
              </div>
            ))}

            {isSimulatingResponse && (
              <div className="flex gap-2.5 items-center text-xs text-slate-400 italic">
                <div className="w-6 h-6 rounded-md bg-emerald-600/20 flex items-center justify-center text-emerald-400 text-xs">
                  <Bot className="w-3.5 h-3.5 animate-spin" />
                </div>
                <span>ChatGPT is thinking...</span>
              </div>
            )}
          </div>

          {/* Interactive Text Box Area */}
          <div className="p-3 bg-[#111624] border-t border-slate-800 flex flex-col gap-2">
            {/* Quick Trigger Bar */}
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400 text-[10px]">
                Click box below, then press:
              </span>
              <button
                onClick={handleTriggerVoice}
                className="px-2 py-0.5 rounded-md bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 text-[10px] font-mono flex items-center gap-1 transition-colors"
                title="Click to trigger Global Prompt"
              >
                <Sparkles className="w-3 h-3 text-indigo-400" />
                <span>Trigger Prompt ({shortcutLabel})</span>
              </button>
            </div>

            {/* Input & Dictate Field */}
            <div className="relative bg-[#090c14] border border-slate-750 focus-within:border-indigo-500 rounded-xl p-2 transition-colors">
              <textarea
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Message ChatGPT... (Press Alt+Space or click mic to dictate)"
                rows={2}
                className="w-full bg-transparent text-slate-100 placeholder-slate-500 text-xs outline-none resize-none pr-16"
              />

              <div className="absolute right-2 bottom-2 flex items-center gap-1">
                {/* Voice Dictation Button */}
                <button
                  onClick={handleTriggerVoice}
                  className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-sm"
                  title="Speak into this text box (Global Prompt)"
                >
                  <Mic className="w-3.5 h-3.5" />
                </button>

                {/* Send Button */}
                <button
                  onClick={handleSend}
                  disabled={!inputValue.trim() || isSimulatingResponse}
                  className={`p-1.5 rounded-lg transition-colors ${
                    inputValue.trim() && !isSimulatingResponse
                      ? 'bg-blue-600 hover:bg-blue-500 text-white'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                  title="Send message"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Quick Prompt Suggestions */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              <span className="text-[10px] text-slate-500 shrink-0">Try:</span>
              {[
                'Draft a modern React component',
                'Explain how voice agents work',
                'Write a quick project proposal',
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => setInputValue(suggestion)}
                  className="px-2 py-0.5 rounded text-[10px] bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white shrink-0 truncate max-w-[160px] border border-slate-750 transition-colors"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
