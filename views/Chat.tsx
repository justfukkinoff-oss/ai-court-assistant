import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, CommonViewProps, View, AgentAction } from '../types';
import { chatWithAgent } from '../services/ai';
import { Send, AlertCircle, Globe, ChevronRight, Volume2, VolumeX } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import AvatarAgent from '../components/AvatarAgent';

const Chat: React.FC<CommonViewProps> = ({ language, toggleLanguage, setView }) => {
  const t = {
      welcome: language === 'en'
        ? "I'm Habeas Copilot. Ask me about charges, appeals, exhaustion of state remedies, or filing a § 2254 petition."
        : 'Soy Habeas Copilot. Pregúnteme por cargos, apelaciones, agotamiento de recursos estatales o cómo presentar una petición del § 2254.',
      placeholder: language === 'en' ? 'Ask about U.S. criminal law or habeas...' : 'Pregunte sobre derecho penal de EE. UU. o hábeas corpus...',
      disclaimer: language === 'en'
        ? 'AI can make mistakes. Not a substitute for a licensed attorney.'
        : 'La IA puede equivocarse. No sustituye a un abogado con licencia.',
      loading: language === 'en' ? 'Thinking...' : 'Pensando...',
      title: language === 'en' ? 'Legal Chat' : 'Chat legal',
  };

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isVoiceOn, setIsVoiceOn] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [collectedData, setCollectedData] = useState<any>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const synth = window.speechSynthesis;

  useEffect(() => {
    if (messages.length === 0) {
        setMessages([{ id: '1', role: 'model', text: t.welcome }]);
    }
  }, [language]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const interval = setInterval(() => {
        setIsSpeaking(synth.speaking);
    }, 100);
    return () => clearInterval(interval);
  }, [synth]);

  const speak = (text: string) => {
      if (!isVoiceOn) return;
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language === 'es' ? 'es-ES' : 'en-US';
      synth.speak(utterance);
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    try {
      // Pass the updated conversation history so the intake agent keeps its state
      const response = await chatWithAgent(newMessages, language);

      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: response.response_text,
        action: response.action !== 'generalAnswer' ? response.action : undefined,
      };

      if (response.data && response.data.collected_petition_fields) {
          setCollectedData(response.data.collected_petition_fields);
      }

      setMessages((prev) => [...prev, botMsg]);
      speak(response.response_text);

    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleActionClick = (action: AgentAction) => {
    if (!setView) return;

    // When the agent has the petition facts, send the user to the § 2254 builder.
    if (action === 'draftPetition' && collectedData) {
        setView(View.PETITION_GENERATOR);
        return;
    }

    switch (action) {
        case 'draftPetition': setView(View.PETITION_GENERATOR); break;
        case 'draftDemandLetter': setView(View.DEMAND_LETTER); break;
        case 'summarizeCase': setView(View.CASE_SUMMARY); break;
        case 'analyzeDocument': setView(View.DOCUMENT_ANALYZER); break;
        case 'offenceChecker': setView(View.LAW_FINDER); break;
        case 'timelineInfo': setView(View.TIMELINE); break;
        case 'rightsInfo': setView(View.RIGHTS); break;
        case 'dictionaryLookup': setView(View.DICTIONARY); break;
        case 'caseSim': setView(View.CASE_SIM); break;
        default: break;
    }
  };

  const getActionLabel = (action: AgentAction) => {
      switch(action) {
          case 'draftPetition': return language === 'en' ? 'Open § 2254 Builder' : 'Abrir el generador del § 2254';
          case 'draftDemandLetter': return language === 'en' ? 'Open Demand Letter' : 'Abrir carta de reclamo';
          case 'summarizeCase': return language === 'en' ? 'Go to Case Summary' : 'Ir al resumen del caso';
          case 'analyzeDocument': return language === 'en' ? 'Go to Document Analyzer' : 'Ir al analizador de documentos';
          case 'offenceChecker': return language === 'en' ? 'Go to Charge Finder' : 'Ir al buscador de cargos';
          case 'timelineInfo': return language === 'en' ? 'View Timeline' : 'Ver la cronología';
          case 'rightsInfo': return language === 'en' ? 'Read Your Rights' : 'Leer sus derechos';
          case 'dictionaryLookup': return language === 'en' ? 'Open Dictionary' : 'Abrir el diccionario';
          case 'caseSim': return language === 'en' ? 'Start Simulation' : 'Iniciar la simulación';
          default: return language === 'en' ? 'Open Tool' : 'Abrir herramienta';
      }
  }

  return (
    <div className="flex flex-col h-full bg-darkbg">
       <div className="p-3 bg-cardbg border-b border-slate-700 flex justify-between items-center shadow-sm z-10">
          <div className="flex items-center space-x-3">
             <AvatarAgent isSpeaking={isSpeaking} size="sm" />
             <h2 className="text-lg font-bold text-white">{t.title}</h2>
          </div>
          <div className="flex items-center space-x-2">
            <button
                onClick={() => {
                    if(isVoiceOn) synth.cancel();
                    setIsVoiceOn(!isVoiceOn);
                }}
                className={`p-2 rounded-full transition-colors ${isVoiceOn ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'}`}
                title="Toggle Voice"
            >
                {isVoiceOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>
            <button
                onClick={toggleLanguage}
                className="flex items-center space-x-1 bg-slate-700 hover:bg-slate-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors border border-slate-600"
            >
                <Globe size={14} />
                <span>{language === 'en' ? 'Español' : 'English'}</span>
            </button>
          </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 flex items-start space-x-2">
            <AlertCircle size={16} className="text-yellow-500 mt-0.5 shrink-0" />
            <p className="text-xs text-yellow-200">{t.disclaimer}</p>
        </div>

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start items-start space-x-2'}`}
          >
            {msg.role === 'model' && (
                <div className="mt-1 hidden sm:block">
                     <AvatarAgent isSpeaking={isSpeaking && msg.id === messages[messages.length-1].id} size="sm" />
                </div>
            )}
            <div className="max-w-[85%] flex flex-col">
                <div
                className={`rounded-2xl p-3 text-sm shadow-sm ${
                    msg.role === 'user'
                    ? 'bg-blue-600 text-white rounded-br-none'
                    : 'bg-cardbg text-slate-200 rounded-bl-none border border-slate-700'
                }`}
                >
                    {msg.role === 'model' ? (
                        <div className="prose prose-invert prose-sm max-w-none">
                            <ReactMarkdown>{msg.text}</ReactMarkdown>
                        </div>
                    ) : (
                        msg.text
                    )}
                </div>
                {msg.role === 'model' && msg.action && (
                    <button
                        onClick={() => handleActionClick(msg.action!)}
                        className="mt-2 self-start flex items-center space-x-2 bg-blue-500/20 text-blue-300 px-4 py-2 rounded-xl text-xs font-bold border border-blue-500/50 hover:bg-blue-500/30 transition-colors animate-fade-in"
                    >
                        <span>{getActionLabel(msg.action)}</span>
                        <ChevronRight size={14} />
                    </button>
                )}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start items-center space-x-2">
            <AvatarAgent isSpeaking={true} size="sm" />
            <div className="bg-cardbg rounded-2xl p-3 rounded-bl-none border border-slate-700 flex items-center space-x-2">
                <div className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                <span className="text-xs text-slate-500 ml-2">{t.loading}</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-3 bg-cardbg border-t border-slate-700">
        <div className="flex items-center space-x-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={t.placeholder}
            className="flex-1 bg-darkbg border border-slate-600 rounded-full px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
          />
          <button
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="bg-blue-600 text-white p-2.5 rounded-full hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Chat;
