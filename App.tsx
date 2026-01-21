
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { BrainVisualizer } from './components/BrainVisualizer';
import { ChatInterface } from './components/ChatInterface';
import { LiveBrainInterface } from './components/LiveBrainInterface';
import { BrainState, Message } from './types';
import { Brain, Cpu, MessageSquare, Zap, Activity, Info } from 'lucide-react';

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [brainState, setBrainState] = useState<BrainState>({
    isThinking: false,
    isSpeaking: false,
    activityLevel: 0.1,
    activeNodes: []
  });
  const [activeTab, setActiveTab] = useState<'chat' | 'live'>('chat');
  const [showWelcome, setShowWelcome] = useState(true);

  const handleMessageAdded = (msg: Message) => {
    setMessages(prev => [...prev, msg]);
  };

  const updateBrainActivity = (isThinking: boolean) => {
    setBrainState(prev => ({
      ...prev,
      isThinking,
      activityLevel: isThinking ? 0.8 : 0.2
    }));
  };

  return (
    <div className="relative h-screen w-screen bg-slate-950 text-slate-200 overflow-hidden">
      {/* Background Brain Visualization */}
      <div className="absolute inset-0 z-0">
        <BrainVisualizer brainState={brainState} />
      </div>

      {/* Header UI */}
      <header className="absolute top-0 left-0 w-full p-6 z-20 pointer-events-none">
        <div className="flex justify-between items-center max-w-7xl mx-auto">
          <div className="flex items-center gap-3 pointer-events-auto group">
            <div className="p-2 bg-cyan-500/10 border border-cyan-500/30 rounded-lg group-hover:bg-cyan-500/20 transition-all duration-500">
              <Brain className="w-8 h-8 text-cyan-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white">CORTEX v1.0</h1>
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${brainState.isThinking ? 'bg-cyan-400 animate-pulse' : 'bg-slate-600'}`}></span>
                <span className="text-[10px] font-mono text-cyan-500/70 tracking-widest uppercase">
                  {brainState.isThinking ? 'Procesando Sinapsis' : 'Sistema en Reposo'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex gap-4 pointer-events-auto">
            <button 
              onClick={() => setActiveTab('chat')}
              className={`flex items-center gap-2 px-4 py-2 rounded-full border transition-all ${
                activeTab === 'chat' 
                  ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300' 
                  : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <MessageSquare size={18} />
              <span className="text-sm font-medium">Interfaz de Texto</span>
            </button>
            <button 
              onClick={() => setActiveTab('live')}
              className={`flex items-center gap-2 px-4 py-2 rounded-full border transition-all ${
                activeTab === 'live' 
                  ? 'bg-purple-500/20 border-purple-500/50 text-purple-300' 
                  : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-700'
              }`}
            >
              <Zap size={18} />
              <span className="text-sm font-medium">Conexión Neural (Voz)</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="relative z-10 h-full flex items-end justify-center pb-8 px-4 pointer-events-none">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 pointer-events-auto">
          
          {/* Left Panel: Stats/Info */}
          <div className="hidden lg:flex lg:col-span-3 flex-col gap-4">
            <div className="glass p-4 rounded-2xl">
              <div className="flex items-center gap-2 mb-4 text-cyan-400">
                <Activity size={16} />
                <h3 className="text-xs font-bold uppercase tracking-widest">Estado Neural</h3>
              </div>
              <div className="space-y-3">
                <StatRow label="Sinapsis Activas" value={brainState.isThinking ? "4,291" : "124"} />
                <StatRow label="Latencia Cognitiva" value="24ms" />
                <StatRow label="Carga de Memoria" value="12.4 GB" />
              </div>
            </div>
            
            <div className="glass p-4 rounded-2xl flex-grow">
               <div className="flex items-center gap-2 mb-4 text-purple-400">
                <Info size={16} />
                <h3 className="text-xs font-bold uppercase tracking-widest">Módulo</h3>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed italic">
                Cortex es un cerebro digital autónomo capaz de razonamiento multicanal. Interactúa para expandir su base de conocimientos.
              </p>
            </div>
          </div>

          {/* Right Panel: Active Interface */}
          <div className="col-span-1 lg:col-span-9 h-[600px] flex flex-col">
            {activeTab === 'chat' ? (
              <ChatInterface 
                messages={messages} 
                onMessageAdded={handleMessageAdded}
                onThinking={updateBrainActivity}
              />
            ) : (
              <LiveBrainInterface onSpeaking={(isSpeaking) => setBrainState(s => ({...s, isSpeaking}))} />
            )}
          </div>
        </div>
      </main>

      {/* Welcome Overlay */}
      {showWelcome && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xl">
          <div className="max-w-md w-full p-8 text-center glass rounded-3xl border-cyan-500/20 shadow-2xl animate-in fade-in zoom-in duration-500">
            <div className="w-20 h-20 bg-cyan-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Cpu className="w-10 h-10 text-cyan-400 animate-pulse" />
            </div>
            <h2 className="text-3xl font-bold text-white mb-3">Sincronización Neural</h2>
            <p className="text-slate-400 mb-8 leading-relaxed">
              Iniciando Cortex. Por favor, prepárate para una conexión de alta fidelidad con tu Cerebro Virtual.
            </p>
            <button 
              onClick={() => setShowWelcome(false)}
              className="w-full py-4 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-2xl transition-all shadow-lg shadow-cyan-900/40"
            >
              ESTABLECER CONEXIÓN
            </button>
          </div>
        </div>
      )}

      {/* Vignette Overlay */}
      <div className="fixed inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,transparent_0%,rgba(2,6,23,0.8)_100%)] z-0"></div>
    </div>
  );
};

const StatRow = ({ label, value }: { label: string, value: string }) => (
  <div className="flex justify-between items-center">
    <span className="text-[10px] font-mono text-slate-500 uppercase">{label}</span>
    <span className="text-xs font-bold text-cyan-300">{value}</span>
  </div>
);

export default App;
