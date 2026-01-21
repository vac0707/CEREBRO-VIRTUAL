
import React, { useMemo } from 'react';

interface DigitalFaceProps {
  volume: number; // 0 to 1
  isListening: boolean;
  isSpeaking: boolean;
}

export const DigitalFace: React.FC<DigitalFaceProps> = ({ volume, isListening, isSpeaking }) => {
  // Calculamos la apertura de la boca basado en el volumen
  const mouthScaleY = useMemo(() => 0.1 + (volume * 1.5), [volume]);
  const glowIntensity = useMemo(() => isSpeaking ? 0.5 + (volume * 0.5) : 0.2, [volume, isSpeaking]);

  return (
    <div className="relative w-64 h-64 flex items-center justify-center">
      {/* Aura de fondo */}
      <div 
        className={`absolute inset-0 rounded-full blur-[60px] transition-all duration-500 ${
          isSpeaking ? 'bg-cyan-500/30' : isListening ? 'bg-purple-500/20' : 'bg-slate-800/10'
        }`}
        style={{ opacity: glowIntensity }}
      />

      <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-[0_0_15px_rgba(34,211,238,0.4)]">
        {/* Contorno del Rostro (Opcional/Minimalista) */}
        <path 
          d="M50,40 Q100,20 150,40 Q180,100 150,160 Q100,190 50,160 Q20,100 50,40" 
          fill="none" 
          stroke="currentColor" 
          strokeWidth="0.5" 
          className="text-cyan-500/20"
        />

        {/* Ojos */}
        <g className="eyes">
          {/* Ojo Izquierdo */}
          <g transform="translate(65, 80)">
             <ellipse 
              cx="0" cy="0" rx="12" ry={isListening ? "12" : "8"} 
              className={`transition-all duration-200 ${isSpeaking ? 'fill-cyan-400' : isListening ? 'fill-purple-400' : 'fill-slate-700'}`}
            />
            <circle cx="0" cy="0" r="4" className="fill-slate-950" />
            {isSpeaking && <circle cx="0" cy="0" r="15" className="fill-none stroke-cyan-400/30 animate-ping" />}
          </g>

          {/* Ojo Derecho */}
          <g transform="translate(135, 80)">
            <ellipse 
              cx="0" cy="0" rx="12" ry={isListening ? "12" : "8"} 
              className={`transition-all duration-200 ${isSpeaking ? 'fill-cyan-400' : isListening ? 'fill-purple-400' : 'fill-slate-700'}`}
            />
            <circle cx="0" cy="0" r="4" className="fill-slate-950" />
            {isSpeaking && <circle cx="0" cy="0" r="15" className="fill-none stroke-cyan-400/30 animate-ping" style={{ animationDelay: '0.2s' }} />}
          </g>
        </g>

        {/* Boca (Neuralizer) */}
        <g transform="translate(100, 145)">
          {/* Línea base de la boca */}
          <rect 
            x="-40" 
            y={-mouthScaleY * 10} 
            width="80" 
            height={Math.max(2, mouthScaleY * 25)} 
            rx="10"
            className={`transition-all duration-75 ${isSpeaking ? 'fill-cyan-400' : 'fill-slate-800'}`}
          />
          
          {/* Ondas de frecuencia laterales si está hablando */}
          {isSpeaking && (
            <>
              <line x1="-55" y1="0" x2="-45" y2="0" stroke="currentColor" strokeWidth="2" className="text-cyan-500" />
              <line x1="45" y1="0" x2="55" y2="0" stroke="currentColor" strokeWidth="2" className="text-cyan-500" />
            </>
          )}
        </g>
        
        {/* Detalles de "Circuitos" en las mejillas */}
        <path d="M40,110 L30,120 M160,110 L170,120" stroke="currentColor" strokeWidth="1" className="text-cyan-500/40" />
      </svg>
    </div>
  );
};
