
import React, { useEffect, useState, useRef } from 'react';
import { GoogleGenAI, Modality, LiveServerMessage } from '@google/genai';
import { decode, decodeAudioData, encode } from '../services/geminiService';

interface LiveCommsProps {
  onClose: () => void;
}

const LiveComms: React.FC<LiveCommsProps> = ({ onClose }) => {
  const [status, setStatus] = useState<'connecting' | 'active' | 'error'>('connecting');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const sessionRef = useRef<any>(null);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef(0);
  const inputContextRef = useRef<AudioContext | null>(null);
  const outputContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    let scriptProcessor: ScriptProcessorNode;

    const setup = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        inputContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
        outputContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

        // Fix: Create GoogleGenAI instance right before connecting to ensure the latest API key is used
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

        const sessionPromise = ai.live.connect({
          model: 'gemini-2.5-flash-native-audio-preview-12-2025',
          callbacks: {
            onopen: () => {
              setStatus('active');
              const source = inputContextRef.current!.createMediaStreamSource(stream);
              scriptProcessor = inputContextRef.current!.createScriptProcessor(4096, 1, 1);
              scriptProcessor.onaudioprocess = (e) => {
                const inputData = e.inputBuffer.getChannelData(0);
                const l = inputData.length;
                const int16 = new Int16Array(l);
                for (let i = 0; i < l; i++) int16[i] = inputData[i] * 32768;
                const pcmBlob = {
                  data: encode(new Uint8Array(int16.buffer)),
                  mimeType: 'audio/pcm;rate=16000',
                };
                // Fix: Solely rely on sessionPromise resolves to send inputs
                sessionPromise.then(session => session.sendRealtimeInput({ media: pcmBlob }));
              };
              source.connect(scriptProcessor);
              scriptProcessor.connect(inputContextRef.current!.destination);
            },
            onmessage: async (msg: LiveServerMessage) => {
              const audioBase64 = msg.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
              if (audioBase64 && outputContextRef.current) {
                setIsSpeaking(true);
                const ctx = outputContextRef.current;
                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
                const buffer = await decodeAudioData(decode(audioBase64), ctx, 24000, 1);
                const source = ctx.createBufferSource();
                source.buffer = buffer;
                source.connect(ctx.destination);
                source.onended = () => {
                  sourcesRef.current.delete(source);
                  if (sourcesRef.current.size === 0) setIsSpeaking(false);
                };
                source.start(nextStartTimeRef.current);
                nextStartTimeRef.current += buffer.duration;
                sourcesRef.current.add(source);
              }
              if (msg.serverContent?.interrupted) {
                sourcesRef.current.forEach(s => {
                  try { s.stop(); } catch(e) {}
                  sourcesRef.current.delete(s);
                });
                nextStartTimeRef.current = 0;
                setIsSpeaking(false);
              }
            },
            onerror: () => setStatus('error'),
            onclose: () => onClose()
          },
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
            systemInstruction: 'You are an AI Flight Director at Cosmos Mission Control. You are concise, technical, and helpful. Use space terminology.',
          }
        });

        sessionRef.current = await sessionPromise;
      } catch (e) {
        setStatus('error');
      }
    };

    setup();
    return () => {
      if (sessionRef.current) sessionRef.current.close();
      if (inputContextRef.current) inputContextRef.current.close();
      if (outputContextRef.current) outputContextRef.current.close();
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 backdrop-blur-xl px-4">
      <div className="glass w-full max-w-md rounded-3xl p-8 border border-indigo-500/30 shadow-[0_0_50px_rgba(79,70,229,0.2)] text-center">
        <div className="mb-6 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${status === 'active' ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Direct Comms Link</span>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="py-12 flex flex-col items-center">
          <div className="relative mb-8">
            <div className={`w-24 h-24 rounded-full border-4 ${isSpeaking ? 'border-indigo-500 scale-110' : 'border-indigo-500/20'} transition-all duration-300 flex items-center justify-center`}>
              <svg className={`w-10 h-10 ${status === 'active' ? 'text-indigo-400' : 'text-slate-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
              </svg>
              {isSpeaking && (
                <div className="absolute -inset-4 border-2 border-indigo-500/30 rounded-full animate-ping" />
              )}
            </div>
          </div>

          <h2 className="text-xl font-bold text-white mb-2">
            {status === 'connecting' ? 'Establishing Uplink...' : status === 'error' ? 'Uplink Failed' : 'Mission Control Active'}
          </h2>
          <p className="text-sm text-slate-400 max-w-xs mx-auto">
            {status === 'active' ? 'Speak naturally to interact with the Flight Director. Audio is streamed in real-time.' : 'Please wait while we secure the quantum channel.'}
          </p>

          <div className="mt-8 flex justify-center space-x-1 h-8 items-end">
            {[...Array(12)].map((_, i) => (
              <div key={i} className={`w-1 bg-indigo-500/40 rounded-full transition-all duration-150 ${status === 'active' ? 'animate-[bounce_1s_infinite]' : 'h-1'}`} style={{ animationDelay: `${i * 0.1}s`, height: isSpeaking ? `${Math.random() * 100}%` : '4px' }} />
            ))}
          </div>
        </div>

        <button onClick={onClose} className="w-full py-4 rounded-xl bg-slate-900 border border-white/5 text-sm font-semibold hover:bg-slate-800 transition-colors">
          Disconnect Link
        </button>
      </div>
    </div>
  );
};

export default LiveComms;
