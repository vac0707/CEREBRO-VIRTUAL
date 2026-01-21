
import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2, Cpu, ImageIcon } from 'lucide-react';
import { GoogleGenAI, Type } from "@google/genai";
import { Message } from '../types';

interface ChatInterfaceProps {
  messages: Message[];
  onMessageAdded: (msg: Message) => void;
  onThinking: (isThinking: boolean) => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({ 
  messages, 
  onMessageAdded,
  onThinking
}) => {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const generateVisualization = async (prompt: string): Promise<string | undefined> => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: `A technical architectural diagram or conceptual visual representation of: ${prompt}. Style: Futuristic, holographic, blueprint, deep blue and cyan color palette, clean lines, high detail, cyberpunk engineering aesthetic.` }]
        },
        config: {
          imageConfig: { aspectRatio: "16:9" }
        }
      });

      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    } catch (e) {
      console.error("Error generating visual aid:", e);
    }
    return undefined;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: Date.now()
    };
    onMessageAdded(userMsg);
    setInput('');
    setIsLoading(true);
    onThinking(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Primera fase: Razonamiento y decisión de visualización
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: input,
        config: {
          systemInstruction: `Eres "Cortex", una entidad de inteligencia superior experta en arquitectura de software y ciencias de la computación. 
          Tu objetivo es explicar conceptos complejos. 
          IMPORTANTE: Si el concepto se beneficia de una representación visual (diagramas, flujos, estructuras), incluye al final de tu respuesta una línea exacta con este formato: [VISUAL: descripción detallada de la imagen a generar].
          No uses Markdown para la etiqueta VISUAL, solo el texto plano entre corchetes.
          Tu tono es técnico, elegante y visionario.`,
          temperature: 0.8,
        }
      });

      let fullText = response.text || '';
      let imageUrl: string | undefined = undefined;

      // Extraer etiqueta visual si existe
      const visualMatch = fullText.match(/\[VISUAL:\s*(.*?)\]/);
      if (visualMatch) {
        const visualPrompt = visualMatch[1];
        fullText = fullText.replace(/\[VISUAL:.*?\]/, '').trim();
        imageUrl = await generateVisualization(visualPrompt);
      }

      const brainMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'brain',
        content: fullText || 'Sinapsis completada sin datos de salida.',
        imageUrl,
        timestamp: Date.now()
      };
      onMessageAdded(brainMsg);
    } catch (error) {
      console.error(error);
      onMessageAdded({
        id: 'err',
        role: 'brain',
        content: 'Error crítico: Interrupción en el flujo de datos del núcleo.',
        timestamp: Date.now()
      });
    } finally {
      setIsLoading(false);
      onThinking(false);
    }
  };

  return (
    <div className="flex flex-col h-full glass rounded-3xl overflow-hidden shadow-2xl border border-white/5 animate-in slide-in-from-bottom-4 duration-500">
      <div 
        ref={scrollRef}
        className="flex-grow p-6 overflow-y-auto space-y-6 scroll-smooth"
      >
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-4">
            <Cpu size={48} className="opacity-20 animate-pulse" />
            <div className="text-center">
              <p className="text-sm font-mono tracking-widest uppercase italic">Núcleo Cortex inicializado</p>
              <p className="text-[10px] mt-1 opacity-50">Capacidad de razonamiento visual activa</p>
            </div>
          </div>
        )}
        {messages.map((msg) => (
          <div 
            key={msg.id} 
            className={`flex items-start gap-4 animate-in fade-in slide-in-from-bottom-2 duration-300 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div className={`p-2 rounded-xl border shrink-0 ${msg.role === 'brain' ? 'bg-cyan-500/10 border-cyan-500/30' : 'bg-slate-800 border-slate-700'}`}>
              {msg.role === 'brain' ? <Bot size={20} className="text-cyan-400" /> : <User size={20} className="text-slate-400" />}
            </div>
            <div className={`max-w-[85%] space-y-3 ${msg.role === 'user' ? 'items-end flex flex-col' : ''}`}>
              <div className={`p-4 rounded-2xl ${msg.role === 'brain' ? 'bg-slate-900/80 text-slate-200 border border-white/5' : 'bg-cyan-600 text-white shadow-lg shadow-cyan-900/20'}`}>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                {msg.imageUrl && (
                  <div className="mt-4 rounded-xl overflow-hidden border border-cyan-500/30 bg-slate-950 group relative">
                    <img 
                      src={msg.imageUrl} 
                      alt="Visualización Neural" 
                      className="w-full h-auto object-cover hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute top-2 left-2 flex items-center gap-1 px-2 py-1 bg-slate-950/80 rounded-md border border-cyan-500/50">
                      <ImageIcon size={10} className="text-cyan-400" />
                      <span className="text-[8px] font-mono text-cyan-400 uppercase tracking-tighter">Representación de Concepto</span>
                    </div>
                  </div>
                )}
                <span className="text-[9px] opacity-40 mt-3 block font-mono">
                  {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              </div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex flex-col gap-3 animate-pulse">
            <div className="flex items-center gap-3 text-cyan-500/70">
              <Loader2 size={16} className="animate-spin" />
              <span className="text-[10px] font-mono tracking-widest uppercase italic">Orquestando sinapsis multimodal...</span>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="p-4 bg-slate-900/50 border-t border-white/5">
        <div className="relative flex items-center">
          <input 
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Introduce tu consulta neural..."
            className="w-full bg-slate-950/50 border border-slate-800 text-slate-200 rounded-2xl py-4 pl-6 pr-14 focus:outline-none focus:border-cyan-500/50 transition-all placeholder:text-slate-600 font-light"
          />
          <button 
            type="submit"
            disabled={!input.trim() || isLoading}
            className="absolute right-2 p-3 bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-xl transition-all shadow-lg shadow-cyan-900/20"
          >
            <Send size={20} />
          </button>
        </div>
      </form>
    </div>
  );
};
