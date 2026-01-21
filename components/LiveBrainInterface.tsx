
import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Volume2, AlertTriangle, Download, ImageIcon, Loader2, Maximize2 } from 'lucide-react';
import { GoogleGenAI, Modality, Blob, LiveServerMessage, Type, FunctionDeclaration } from '@google/genai';
import { DigitalFace } from './DigitalFace';

interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  timestamp: number;
}

interface LiveBrainInterfaceProps {
  onSpeaking: (isSpeaking: boolean) => void;
}

export const LiveBrainInterface: React.FC<LiveBrainInterfaceProps> = ({ onSpeaking }) => {
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [volume, setVolume] = useState(0);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [gallery, setGallery] = useState<GeneratedImage[]>([]);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);
  const nextStartTimeRef = useRef(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const sessionPromiseRef = useRef<any>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Definición de la función para que la IA la invoque
  const visualizeFunction: FunctionDeclaration = {
    name: 'visualizeConcept',
    parameters: {
      type: Type.OBJECT,
      description: 'Genera una visualización técnica, arquitectónica o conceptual de alta fidelidad basada en la conversación.',
      properties: {
        prompt: {
          type: Type.STRING,
          description: 'Descripción detallada de la imagen técnica a generar.',
        },
      },
      required: ['prompt'],
    },
  };

  const updateVolume = () => {
    if (outputAnalyserRef.current && isAiSpeaking) {
      const dataArray = new Uint8Array(outputAnalyserRef.current.frequencyBinCount);
      outputAnalyserRef.current.getByteTimeDomainData(dataArray);
      
      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        const v = (dataArray[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / dataArray.length);
      setVolume(Math.min(1, rms * 5));
    } else {
      setVolume(0);
    }
    animationFrameRef.current = requestAnimationFrame(updateVolume);
  };

  useEffect(() => {
    animationFrameRef.current = requestAnimationFrame(updateVolume);
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [isAiSpeaking]);

  const handleImageGeneration = async (prompt: string) => {
    setIsGeneratingImage(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: `High-tech technical blueprint or conceptual visualization of: ${prompt}. Cinematic lighting, 8k resolution, holographic aesthetic, blueprint style, neon cyan details.` }]
        },
        config: {
          imageConfig: { aspectRatio: "16:9" }
        }
      });

      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          const url = `data:image/png;base64,${part.inlineData.data}`;
          const newImg: GeneratedImage = {
            id: Date.now().toString(),
            url,
            prompt,
            timestamp: Date.now()
          };
          setGallery(prev => [newImg, ...prev]);
          return "Image successfully generated and shown to the user.";
        }
      }
    } catch (err) {
      console.error("Image tool error:", err);
      return "Failed to generate image due to neural connection error.";
    } finally {
      setIsGeneratingImage(false);
    }
    return "No image data received.";
  };

  const stopSession = () => {
    setIsActive(false);
    setIsAiSpeaking(false);
    onSpeaking(false);
    if (sessionPromiseRef.current) {
        sessionPromiseRef.current.then((session: any) => session.close());
    }
  };

  const startSession = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      outputAnalyserRef.current = outputAudioContextRef.current.createAnalyser();
      outputAnalyserRef.current.fftSize = 256;
      outputAnalyserRef.current.connect(outputAudioContextRef.current.destination);

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => {
            setIsActive(true);
            const source = audioContextRef.current!.createMediaStreamSource(stream);
            const scriptProcessor = audioContextRef.current!.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createBlob(inputData);
              sessionPromise.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };
            
            source.connect(scriptProcessor);
            scriptProcessor.connect(audioContextRef.current!.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            // Manejo de llamadas a funciones (Imagen)
            if (message.toolCall) {
              for (const fc of message.toolCall.functionCalls) {
                if (fc.name === 'visualizeConcept') {
                  const result = await handleImageGeneration(fc.args.prompt as string);
                  sessionPromise.then((session) => {
                    session.sendToolResponse({
                      functionResponses: { id: fc.id, name: fc.name, response: { result } }
                    });
                  });
                }
              }
            }

            const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (audioData && outputAudioContextRef.current && outputAnalyserRef.current) {
              setIsAiSpeaking(true);
              onSpeaking(true);
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputAudioContextRef.current.currentTime);
              const buffer = await decodeAudioData(decode(audioData), outputAudioContextRef.current, 24000, 1);
              const source = outputAudioContextRef.current.createBufferSource();
              source.buffer = buffer;
              source.connect(outputAnalyserRef.current);
              source.onended = () => {
                sourcesRef.current.delete(source);
                if (sourcesRef.current.size === 0) {
                  onSpeaking(false);
                  setIsAiSpeaking(false);
                }
              };
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += buffer.duration;
              sourcesRef.current.add(source);
            }

            if (message.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => s.stop());
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
              setIsAiSpeaking(false);
            }
          },
          onerror: (e) => {
            console.error("Live API Error:", e);
            setError("Fallo en la sincronización.");
            stopSession();
          },
          onclose: () => setIsActive(false)
        },
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: 'Eres Cortex. Eres un experto técnico. Puedes visualizar conceptos complejos usando la herramienta visualizeConcept cuando sea necesario o el usuario lo pida. Sé analítico.',
          tools: [{ functionDeclarations: [visualizeFunction] }],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
        }
      });

      sessionPromiseRef.current = sessionPromise;
    } catch (err) {
      console.error(err);
      setError("No se pudo acceder al micrófono.");
    }
  };

  function createBlob(data: Float32Array): Blob {
    const int16 = new Int16Array(data.length);
    for (let i = 0; i < data.length; i++) int16[i] = data[i] * 32768;
    return { data: encode(new Uint8Array(int16.buffer)), mimeType: 'audio/pcm;rate=16000' };
  }

  function encode(bytes: Uint8Array) {
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
  }

  function decode(base64: string) {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
    return bytes;
  }

  async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
    for (let c = 0; c < numChannels; c++) {
      const channelData = buffer.getChannelData(c);
      for (let i = 0; i < frameCount; i++) channelData[i] = dataInt16[i * numChannels + c] / 32768.0;
    }
    return buffer;
  }

  return (
    <div className="flex h-full gap-4 animate-in slide-in-from-bottom-4 duration-500">
      {/* Main Interaction Area */}
      <div className="flex-grow flex flex-col glass rounded-3xl overflow-hidden p-8">
        <div className="flex-grow flex flex-col items-center justify-center text-center space-y-6">
          <DigitalFace 
            volume={volume} 
            isListening={isActive && !isAiSpeaking && !isGeneratingImage} 
            isSpeaking={isAiSpeaking} 
          />

          <div className="max-w-md">
            <h2 className="text-xl font-bold text-white mb-2">
              {isActive ? 'Conexión Neural Activa' : 'Interfaz Vocal Preparada'}
            </h2>
            {isGeneratingImage && (
              <div className="flex items-center justify-center gap-2 text-purple-400 animate-pulse mb-4">
                <Loader2 className="animate-spin w-4 h-4" />
                <span className="text-xs font-mono uppercase tracking-widest">Materializando Visión...</span>
              </div>
            )}
            <button 
              onClick={isActive ? stopSession : startSession}
              className={`flex items-center gap-3 px-10 py-4 rounded-2xl font-bold transition-all mx-auto ${
                isActive 
                  ? 'bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20' 
                  : 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-xl shadow-cyan-900/30'
              }`}
            >
              {isActive ? <MicOff size={20} /> : <Mic size={20} />}
              {isActive ? 'TERMINAR SESIÓN' : 'SINCRONIZAR VOZ'}
            </button>
          </div>
        </div>
        
        {error && (
            <div className="flex items-center gap-2 text-red-400 text-xs bg-red-400/10 border border-red-400/20 px-4 py-2 rounded-lg mx-auto mt-4">
                <AlertTriangle size={14} />
                <span>{error}</span>
            </div>
        )}
      </div>

      {/* Neural Output Gallery */}
      <div className="w-80 glass rounded-3xl overflow-hidden flex flex-col border border-white/5">
        <div className="p-4 border-b border-white/10 flex items-center gap-2 bg-slate-900/50">
          <ImageIcon size={16} className="text-purple-400" />
          <h3 className="text-xs font-bold uppercase tracking-widest text-slate-300">Hallazgos Neurales</h3>
        </div>
        
        <div className="flex-grow overflow-y-auto p-4 space-y-4">
          {gallery.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-600 text-center p-4">
              <div className="w-12 h-12 rounded-full border border-dashed border-slate-700 flex items-center justify-center mb-4">
                <ImageIcon size={20} />
              </div>
              <p className="text-[10px] font-mono uppercase">Di "Genera una imagen de..." para ver resultados aquí</p>
            </div>
          ) : (
            gallery.map((img) => (
              <div key={img.id} className="group relative rounded-xl overflow-hidden border border-white/5 bg-slate-950 animate-in fade-in zoom-in duration-300">
                <img src={img.url} alt={img.prompt} className="w-full aspect-video object-cover" />
                <div className="absolute inset-0 bg-slate-950/80 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-4 space-y-2">
                  <p className="text-[9px] text-white font-mono line-clamp-3 text-center mb-2">{img.prompt}</p>
                  <div className="flex gap-2">
                    <a 
                      href={img.url} 
                      download={`cortex-vision-${img.id}.png`}
                      className="p-2 bg-cyan-600 hover:bg-cyan-500 rounded-lg text-white transition-colors"
                      title="Descargar Visión"
                    >
                      <Download size={14} />
                    </a>
                    <button className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-white transition-colors">
                      <Maximize2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
        
        <div className="p-3 bg-slate-900/80 text-[9px] font-mono text-slate-500 border-t border-white/5 text-center italic">
          Resultados renderizados en tiempo real via Gemini 2.5 Flash
        </div>
      </div>
    </div>
  );
};
