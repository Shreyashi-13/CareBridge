import React, { useState, useRef, useEffect } from 'react';
import { 
  MessageSquare, 
  Send, 
  ShieldCheck, 
  Sparkles, 
  AlertTriangle, 
  Volume2, 
  VolumeX, 
  CheckCircle2, 
  Pill,
  X,
  Stethoscope
} from 'lucide-react';
import { AvatarChatMessage, PatientProfile } from '../types';
import { generateAvatarTriageResponse } from '../services/clinicalAiService';
import { carebridgeApi, getSessionToken } from '../services/api';

interface AvatarCompanionProps {
  profile: PatientProfile;
  activeMeds: string[];
  recentVitals?: { bp: string; hr: number };
  onNavigateToEmergency?: () => void;
}

export const AvatarCompanion: React.FC<AvatarCompanionProps> = ({
  profile,
  activeMeds,
  recentVitals,
  onNavigateToEmergency
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<AvatarChatMessage[]>([
    {
      id: 'msg-01',
      sender: 'priya',
      text: `Hello there! I am Dr. Priya, your AI care companion. I can see ${activeMeds.length > 0 ? `your medications (${activeMeds.join(', ')})` : 'your care plan'} and recent vitals. How are you feeling today?`,
      timestamp: 'Just now',
      triageLevel: 'safe',
      actionableStep: 'Feel free to share any symptoms, ask about missed doses, or check pill interactions.'
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [speechEnabled, setSpeechEnabled] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const speakText = (text: string) => {
    if (!speechEnabled || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.1;
    window.speechSynthesis.speak(utterance);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userText = input.trim();
    const userMsg: AvatarChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    setTimeout(async () => {
      let triage;
      if (getSessionToken()) {
        try {
          triage = await carebridgeApi.triageChat(userText);
        } catch {
          triage = {
            ...generateAvatarTriageResponse(
              userText,
              profile.chronicConditions,
              activeMeds,
              recentVitals
            ),
            engine: 'Browser rules (offline)',
          };
        }
      } else {
        triage = {
          ...generateAvatarTriageResponse(
            userText,
            profile.chronicConditions,
            activeMeds,
            recentVitals
          ),
          engine: 'Browser rules (offline)',
        };
      }

      const priyaMsg: AvatarChatMessage = {
        id: `priya-${Date.now()}`,
        sender: 'priya',
        text: triage.speech,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        triageLevel: triage.triageLevel,
        actionableStep: triage.actionableStep,
        fdaSafetyCheck: triage.fdaSafetyCheck,
        engine: triage.engine
      };

      setMessages(prev => [...prev, priyaMsg]);
      setIsTyping(false);
      speakText(triage.speech);
    }, 700);
  };

  return (
    <>
      {/* Floating Avatar Trigger Button (Dr. Priya Badge) */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-40 bg-white p-2.5 rounded-full shadow-2xl border-2 border-[#8BC43F] hover:scale-105 active:scale-95 transition-all flex items-center gap-3 group"
          title="Chat with Dr. Priya Avatar"
        >
          <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-[#8BC43F] shadow-sm">
            <img
              src="/dr-priya.jpg"
              alt="Dr. Priya"
              className="w-full h-full object-cover object-top"
            />
            <span className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-[#8BC43F] border-2 border-white animate-pulse" />
          </div>
          <div className="text-left pr-3 hidden sm:block">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-[#17324D]">Dr. Priya AI</span>
              <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-100 text-[#3E754B] font-bold">ONLINE</span>
            </div>
            <p className="text-[11px] text-[#343B38]/70">Tap to speak or check symptoms</p>
          </div>
        </button>
      )}

      {/* Interactive Avatar Chat Window / Drawer */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-full max-w-md bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col h-[560px] animate-in fade-in slide-in-from-bottom-4 duration-300">
          
          {/* Header with Dr. Priya Persona & Avatar Visual */}
          <div className="bg-[#17324D] text-white p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative w-11 h-11 rounded-full overflow-hidden border-2 border-[#8BC43F]">
                <img
                  src="/dr-priya.jpg"
                  alt="Dr. Priya"
                  className="w-full h-full object-cover object-top"
                />
                <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#8BC43F] border-2 border-[#17324D]" />
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold">Dr. Priya</h3>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#8BC43F] text-white font-semibold">
                    AI Care
                  </span>
                </div>
                <p className="text-[11px] text-emerald-200">Personalized Health Assistant</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setSpeechEnabled(!speechEnabled)}
                className={`p-1.5 rounded-lg transition-colors ${speechEnabled ? 'text-[#8BC43F] bg-white/10' : 'text-gray-400 hover:text-white'}`}
                title={speechEnabled ? 'Mute Speech' : 'Enable Voice Speech'}
              >
                {speechEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>

              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Patient Context Ribbon (Matches PPT Slide 03/04: Conditions, Allergies & Adherence) */}
          <div className="bg-[#F7F9F4] px-4 py-2 border-b border-gray-100 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2 truncate">
              <span className="text-gray-500">Context:</span>
              <span className="font-semibold text-[#17324D]">{profile.name}{profile.age > 0 ? ` (${profile.age}y)` : ''}</span>
              <span className="text-gray-300">•</span>
              <span className="text-[#3E754B] font-medium truncate">{profile.chronicConditions[0] || 'No conditions listed'}</span>
            </div>
            <div className="shrink-0 flex items-center gap-1 text-[11px] font-bold text-[#17324D] bg-white px-2 py-0.5 rounded-full border border-gray-200">
              <Sparkles className="w-3 h-3 text-[#8BC43F]" />
              <span>Score: {profile.adherenceScore}/100</span>
            </div>
          </div>

          {/* Chat Messages Body */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-gray-50/40">
            {messages.map((msg) => {
              const isPriya = msg.sender === 'priya';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isPriya ? 'items-start' : 'items-end'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl p-3.5 text-xs shadow-xs leading-relaxed ${
                      isPriya
                        ? 'bg-white text-[#343B38] border border-gray-100 rounded-tl-none'
                        : 'bg-[#17324D] text-white rounded-tr-none'
                    }`}
                  >
                    <p>{msg.text}</p>

                    {/* Actionable Step Pill */}
                    {msg.actionableStep && (
                      <div className="mt-2.5 pt-2 border-t border-gray-100 flex items-start gap-1.5 text-[11px] text-[#3E754B] font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#8BC43F] shrink-0 mt-0.5" />
                        <span>{msg.actionableStep}</span>
                      </div>
                    )}

                    {/* OpenFDA Drug Safety Verification Badge */}
                    {msg.fdaSafetyCheck && (
                      <div className="mt-1.5 p-1.5 rounded-lg bg-emerald-50 text-[10px] text-[#3E754B] font-semibold flex items-center gap-1.5 border border-emerald-100">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#8BC43F] shrink-0" />
                        <span className="truncate">{msg.fdaSafetyCheck}</span>
                      </div>
                    )}

                    {/* Urgent Warning if ER flagged */}
                    {msg.triageLevel === 'urgent_er' && (
                      <div className="mt-2 p-2 rounded-xl bg-red-50 border border-red-200 text-red-700 font-bold text-[11px] flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 text-red-600 animate-bounce" />
                          <span>Critical Emergency Flagged</span>
                        </div>
                        {onNavigateToEmergency && (
                          <button
                            onClick={() => {
                              setIsOpen(false);
                              onNavigateToEmergency();
                            }}
                            className="px-2.5 py-1 rounded bg-red-600 text-white text-[10px] font-bold uppercase hover:bg-red-700"
                          >
                            Open SOS
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] text-gray-400 mt-1 px-1">
                    {msg.timestamp}{msg.engine ? ` • ${msg.engine}` : ''}
                  </span>
                </div>
              );
            })}

            {isTyping && (
              <div className="flex items-center gap-2 p-3 bg-white rounded-2xl border border-gray-100 max-w-[140px]">
                <div className="w-2 h-2 rounded-full bg-[#8BC43F] animate-bounce" />
                <div className="w-2 h-2 rounded-full bg-[#8BC43F] animate-bounce [animation-delay:0.2s]" />
                <div className="w-2 h-2 rounded-full bg-[#8BC43F] animate-bounce [animation-delay:0.4s]" />
                <span className="text-[11px] text-gray-400 font-medium">Dr. Priya typing...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Context Prompt Suggestions */}
          <div className="px-3 py-2 bg-white border-t border-gray-100 flex gap-1.5 overflow-x-auto text-[11px]">
            <button
              onClick={() => setInput("What if I forgot my Lisinopril dose this morning?")}
              className="px-2.5 py-1 rounded-full bg-[#F7F9F4] text-[#3E754B] font-semibold border border-gray-200 hover:border-[#8BC43F] whitespace-nowrap shrink-0"
            >
              💊 Missed medication dose?
            </button>
            <button
              onClick={() => setInput("I have a dull tension headache and feeling tired.")}
              className="px-2.5 py-1 rounded-full bg-[#F7F9F4] text-[#17324D] font-semibold border border-gray-200 hover:border-[#8BC43F] whitespace-nowrap shrink-0"
            >
              🤕 Log headache symptom
            </button>
            <button
              onClick={() => setInput("Can I take Aspirin with Lisinopril safely?")}
              className="px-2.5 py-1 rounded-full bg-[#F7F9F4] text-[#3E754B] font-semibold border border-gray-200 hover:border-[#8BC43F] whitespace-nowrap shrink-0"
            >
              🔍 OpenFDA Drug Check
            </button>
          </div>

          {/* Message Input Box */}
          <form onSubmit={handleSend} className="p-3 bg-white border-t border-gray-100 flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Dr. Priya anything about symptoms, meds..."
              className="flex-1 px-3.5 py-2.5 bg-[#F7F9F4] rounded-full text-xs text-[#17324D] placeholder-gray-400 border border-gray-200 focus:outline-none focus:border-[#8BC43F]"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="p-2.5 rounded-full bg-[#8BC43F] hover:bg-[#7cb435] text-white disabled:opacity-40 transition-colors shadow-xs"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

        </div>
      )}
    </>
  );
};
