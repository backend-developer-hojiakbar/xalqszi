import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, X } from 'lucide-react';
import { connectLiveSession } from '../services/geminiService';

interface LiveAssistantProps {
  onClose: () => void;
}

export const LiveAssistant: React.FC<LiveAssistantProps> = ({ onClose }) => {
  const [isActive, setIsActive] = useState(false);
  const [status, setStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle');
  
  // Audio Refs
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const sessionRef = useRef<{ sendAudio: (d: string) => void, close: () => void } | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);

  // Helper to process input audio (PCM 16-bit)
  const processInputAudio = (inputData: Float32Array) => {
    const l = inputData.length;
    const int16 = new Int16Array(l);
    for (let i = 0; i < l; i++) {
      int16[i] = inputData[i] * 32768;
    }
    const uint8 = new Uint8Array(int16.buffer);
    
    // Manual binary to string for btoa
    let binary = '';
    const len = uint8.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(uint8[i]);
    }
    const b64 = btoa(binary);

    if (sessionRef.current) {
        sessionRef.current.sendAudio(b64);
    }
  };

  // Helper to play output audio (PCM 16-bit)
  const playOutputAudio = (data: Uint8Array) => {
      const ctx = outputAudioContextRef.current;
      if(!ctx) return;

      const float32 = new Float32Array(data.length / 2);
      const dataView = new DataView(data.buffer);
      
      for(let i = 0; i < data.length / 2; i++) {
          float32[i] = dataView.getInt16(i * 2, true) / 32768.0;
      }

      const buffer = ctx.createBuffer(1, float32.length, 24000); // Live API usually sends 24k
      buffer.getChannelData(0).set(float32);

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);

      const currentTime = ctx.currentTime;
      const startTime = Math.max(currentTime, nextStartTimeRef.current);
      source.start(startTime);
      nextStartTimeRef.current = startTime + buffer.duration;
  };

  const startSession = async () => {
    try {
        setStatus('connecting');
        
        // 1. Setup Audio Input
        const stream = await navigator.mediaDevices.getUserMedia({ audio: {
            sampleRate: 16000,
            channelCount: 1
        } });
        streamRef.current = stream;

        const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        inputAudioContextRef.current = inputCtx;
        
        const source = inputCtx.createMediaStreamSource(stream);
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;

        processor.onaudioprocess = (e) => {
            const inputData = e.inputBuffer.getChannelData(0);
            processInputAudio(inputData);
        };

        source.connect(processor);
        processor.connect(inputCtx.destination); // Required for script processor to run

        // 2. Setup Audio Output
        const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        outputAudioContextRef.current = outputCtx;
        nextStartTimeRef.current = outputCtx.currentTime;

        // 3. Connect to Gemini Live
        const session = await connectLiveSession(
            (data) => playOutputAudio(data),
            () => stopSession()
        );
        sessionRef.current = session;

        setIsActive(true);
        setStatus('connected');
    } catch (e) {
        console.error(e);
        setStatus('error');
    }
  };

  const stopSession = () => {
      if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
      if (inputAudioContextRef.current) inputAudioContextRef.current.close();
      if (outputAudioContextRef.current) outputAudioContextRef.current.close();
      if (sessionRef.current) sessionRef.current.close();
      
      setIsActive(false);
      setStatus('idle');
  };

  useEffect(() => {
      return () => stopSession();
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl relative overflow-hidden">
        {/* Background Animation */}
        {isActive && (
            <div className="absolute inset-0 z-0 opacity-10 bg-gradient-to-r from-blue-500 to-purple-500 animate-pulse"></div>
        )}

        <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-gray-800 z-10">
            <X className="w-6 h-6" />
        </button>

        <div className="relative z-10 flex flex-col items-center gap-6">
            <div className={`w-24 h-24 rounded-full flex items-center justify-center transition-all duration-500 ${isActive ? 'bg-red-100 shadow-[0_0_40px_rgba(239,68,68,0.4)]' : 'bg-gray-100'}`}>
                {isActive ? (
                    <Volume2 className="w-10 h-10 text-red-500 animate-bounce" />
                ) : (
                    <Mic className="w-10 h-10 text-gray-400" />
                )}
            </div>

            <div className="text-center">
                <h3 className="text-xl font-bold text-slate-900">
                    {status === 'connecting' ? 'Bog\'lanmoqda...' : 
                     status === 'connected' ? 'Jonli Efirda' : 
                     "Xalq So'zi Ovozli Yordamchi"}
                </h3>
                <p className="text-slate-500 mt-2 text-sm">
                    Gemini 2.5 Live API orqali real vaqtda suhbatlashing.
                </p>
            </div>

            {status === 'error' && (
                <p className="text-red-500 text-sm">Xatolik yuz berdi. Iltimos qayta urinib ko'ring.</p>
            )}

            <button
                onClick={isActive ? stopSession : startSession}
                className={`w-full py-4 rounded-xl font-bold text-lg transition-all ${
                    isActive 
                    ? 'bg-red-500 hover:bg-red-600 text-white' 
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
            >
                {isActive ? (
                    <span className="flex items-center justify-center gap-2">
                        <MicOff className="w-5 h-5" /> Suhbatni Tugatish
                    </span>
                ) : (
                    <span className="flex items-center justify-center gap-2">
                        <Mic className="w-5 h-5" /> Suhbatni Boshlash
                    </span>
                )}
            </button>
        </div>
      </div>
    </div>
  );
};
