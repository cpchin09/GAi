
import React, { useState, useRef, useEffect } from 'react';
// Fix: Added missing decodeAudioData import from geminiService
import { performCosmicSearch, performDeepAnalysis, performGeospatialSearch, generateCosmicImage, generateAudioBriefing, generateCosmicVideo, decodeAudioData } from './services/geminiService';
import { SearchResult } from './types';
import SourceBadge from './components/SourceBadge';
import LiveComms from './components/LiveComms';

const App: React.FC = () => {
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAnalyticalMode, setIsAnalyticalMode] = useState(false);
  const [isGeospatialMode, setIsGeospatialMode] = useState(false);
  
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [showLiveComms, setShowLiveComms] = useState(false);
  
  const [result, setResult] = useState<SearchResult | null>(null);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [history, setHistory] = useState<SearchResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => console.log("Geolocation denied.")
      );
    }
  }, []);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);
    setGeneratedImageUrl(null);
    setGeneratedVideoUrl(null);
    try {
      let data: SearchResult;
      if (isAnalyticalMode) {
        data = await performDeepAnalysis(query);
      } else if (isGeospatialMode) {
        data = await performGeospatialSearch(query, userLocation?.lat, userLocation?.lng);
      } else {
        data = await performCosmicSearch(query);
      }
      setResult(data);
      setHistory(prev => [data, ...prev].slice(0, 10));
      setQuery('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVisualize = async () => {
    if (!result || isGeneratingImage) return;
    setIsGeneratingImage(true);
    try {
      const url = await generateCosmicImage(result.text.substring(0, 500));
      setGeneratedImageUrl(url);
    } catch (err) { setError("Failed to generate visualization feed."); }
    finally { setIsGeneratingImage(false); }
  };

  const handleSimulate = async () => {
    if (!result || isGeneratingVideo) return;
    // Fix: Properly use await with hasSelectedApiKey and openSelectKey
    const hasKey = await (window as any).aistudio?.hasSelectedApiKey();
    if (!hasKey) {
      await (window as any).aistudio?.openSelectKey();
    }
    
    setIsGeneratingVideo(true);
    try {
      const url = await generateCosmicVideo(result.text.substring(0, 200));
      setGeneratedVideoUrl(url);
    } catch (err: any) {
      // Fix: Handle error by prompting for key selection again as per guidelines
      if (err.message?.includes("Requested entity was not found")) {
        await (window as any).aistudio?.openSelectKey();
      }
      setError("Failed to generate cinematic simulation.");
    } finally { setIsGeneratingVideo(false); }
  };

  const handleListen = async () => {
    if (!result || isPlayingAudio) return;
    setIsPlayingAudio(true);
    try {
      if (!audioContextRef.current) audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      const ctx = audioContextRef.current;
      const audioData = await generateAudioBriefing(result.text.substring(0, 1000));
      // Fix: Now uses the correctly imported decodeAudioData function
      const buffer = await decodeAudioData(audioData, ctx, 24000, 1);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.onended = () => setIsPlayingAudio(false);
      source.start();
    } catch (err) {
      setError("Failed to establish audio link.");
      setIsPlayingAudio(false);
    }
  };

  const quickSearch = (q: string) => {
    setQuery(q);
    setTimeout(() => {
      const form = document.getElementById('search-form') as HTMLFormElement;
      form?.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    }, 10);
  };

  return (
    <div className="min-h-screen cosmic-gradient text-slate-100 flex flex-col font-['Inter']">
      {showLiveComms && <LiveComms onClose={() => setShowLiveComms(false)} />}
      
      <header className="sticky top-0 z-50 glass border-b border-white/5 px-6 py-4 flex justify-between items-center">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Cosmos <span className="text-indigo-400">Intel</span></h1>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Orbital Command & Navigation</p>
          </div>
        </div>
        <div className="flex items-center space-x-6">
          <div className="hidden lg:flex items-center bg-slate-900/50 rounded-full px-4 py-1.5 border border-white/5 space-x-4">
            <label className="flex items-center space-x-2 cursor-pointer group">
              <input type="checkbox" checked={isAnalyticalMode} onChange={(e) => { setIsAnalyticalMode(e.target.checked); if(e.target.checked) setIsGeospatialMode(false); }} className="hidden" />
              <div className={`w-3 h-3 rounded-full border border-indigo-500 ${isAnalyticalMode ? 'bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.6)]' : 'bg-transparent'}`} />
              <span className={`text-[10px] font-bold uppercase tracking-tighter ${isAnalyticalMode ? 'text-indigo-400' : 'text-slate-500'}`}>Analytical Mode</span>
            </label>
            <label className="flex items-center space-x-2 cursor-pointer group">
              <input type="checkbox" checked={isGeospatialMode} onChange={(e) => { setIsGeospatialMode(e.target.checked); if(e.target.checked) setIsAnalyticalMode(false); }} className="hidden" />
              <div className={`w-3 h-3 rounded-full border border-teal-500 ${isGeospatialMode ? 'bg-teal-500 shadow-[0_0_8px_rgba(20,184,166,0.6)]' : 'bg-transparent'}`} />
              <span className={`text-[10px] font-bold uppercase tracking-tighter ${isGeospatialMode ? 'text-teal-400' : 'text-slate-500'}`}>Geospatial Scan</span>
            </label>
          </div>
          <button onClick={() => setShowLiveComms(true)} className="flex items-center px-4 py-2 bg-indigo-600/20 border border-indigo-500/40 rounded-full text-xs font-bold uppercase tracking-widest text-indigo-300 hover:bg-indigo-600/40 transition-all">
            <span className="w-2 h-2 bg-indigo-400 rounded-full mr-2 animate-pulse" /> Direct Comms
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <section className="glass rounded-2xl p-6 shadow-2xl relative overflow-hidden border-indigo-500/10">
            <div className={`absolute top-0 right-0 w-48 h-48 blur-3xl pointer-events-none transition-all duration-500 ${isAnalyticalMode ? 'bg-indigo-600/10' : isGeospatialMode ? 'bg-teal-600/10' : 'bg-indigo-600/5'}`} />
            <h2 className="text-sm font-bold uppercase tracking-widest mb-4 flex items-center text-indigo-300">
              <span className="w-2 h-2 bg-indigo-500 rounded-full mr-2 animate-pulse" />
              {isAnalyticalMode ? 'Pro Thinking Engine' : isGeospatialMode ? 'Planetary Mapping' : 'Intelligence Interface'}
            </h2>
            <form id="search-form" onSubmit={handleSearch} className="relative">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isAnalyticalMode ? "Enter complex physics problem..." : isGeospatialMode ? "Locate launch sites or facilities..." : "Search mission updates..."}
                className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl py-4 pl-5 pr-32 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 transition-all text-slate-200"
              />
              <button type="submit" disabled={isLoading} className={`absolute right-2 top-2 bottom-2 px-6 rounded-lg font-bold text-xs uppercase tracking-widest transition-all ${isAnalyticalMode ? 'bg-indigo-600 shadow-indigo-600/30' : isGeospatialMode ? 'bg-teal-600 shadow-teal-600/30' : 'bg-indigo-600 shadow-indigo-600/30'} hover:scale-[1.02] active:scale-95 text-white shadow-lg`}>
                {isLoading ? 'Processing...' : 'Execute'}
              </button>
            </form>
            {error && <div className="mt-4 p-4 bg-red-900/20 border border-red-500/50 rounded-lg text-red-200 text-xs font-mono">{error}</div>}
          </section>

          <section className="space-y-6">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-24 space-y-6">
                <div className="relative w-20 h-20">
                  <div className={`absolute inset-0 border-4 border-t-transparent rounded-full animate-spin ${isAnalyticalMode ? 'border-indigo-500' : isGeospatialMode ? 'border-teal-500' : 'border-indigo-500'}`} />
                  <div className="absolute inset-4 border-2 border-slate-800 rounded-full" />
                </div>
                <div className="text-center">
                  <p className="text-xs font-mono tracking-[0.3em] uppercase animate-pulse">
                    {isAnalyticalMode ? 'Running Pro Reasoning // 10k Budget' : isGeospatialMode ? 'Accessing Satellite Mapping...' : 'Syncing Orbital Data...'}
                  </p>
                </div>
              </div>
            ) : result ? (
              <div className={`glass rounded-2xl overflow-hidden shadow-2xl transition-all border ${isAnalyticalMode ? 'border-indigo-500/30' : isGeospatialMode ? 'border-teal-500/30' : 'border-white/5'}`}>
                <div className={`${isAnalyticalMode ? 'bg-indigo-600/10' : isGeospatialMode ? 'bg-teal-600/10' : 'bg-indigo-600/10'} px-6 py-4 border-b border-white/5 flex justify-between items-center`}>
                  <div className="flex items-center space-x-3">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Briefing ID: {result.timestamp.toString().slice(-6)}</span>
                    {isAnalyticalMode && <span className="bg-indigo-500/20 text-indigo-400 text-[8px] px-2 py-0.5 rounded-full font-bold">DEEP_REASONING_ACTIVE</span>}
                  </div>
                  <div className="flex space-x-2">
                    <button onClick={handleListen} disabled={isPlayingAudio} className="p-2 hover:bg-white/10 rounded-lg transition-colors text-slate-400 hover:text-white" title="Listen"><svg className={`w-4 h-4 ${isPlayingAudio ? 'text-indigo-400 animate-pulse' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /></svg></button>
                    <button onClick={handleVisualize} disabled={isGeneratingImage} className="p-2 hover:bg-white/10 rounded-lg transition-colors text-slate-400 hover:text-white" title="Visual Feed"><svg className={`w-4 h-4 ${isGeneratingImage ? 'animate-spin text-indigo-400' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg></button>
                    <button onClick={handleSimulate} disabled={isGeneratingVideo} className="p-2 hover:bg-white/10 rounded-lg transition-colors text-slate-400 hover:text-white" title="Video Simulation"><svg className={`w-4 h-4 ${isGeneratingVideo ? 'animate-pulse text-indigo-400' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg></button>
                  </div>
                </div>
                <div className="p-8">
                  {generatedVideoUrl && <div className="mb-8 relative rounded-xl overflow-hidden border border-white/10 shadow-2xl"><video src={generatedVideoUrl} controls autoPlay loop className="w-full" /><div className="absolute top-4 right-4 px-2 py-1 bg-black/60 backdrop-blur rounded text-[8px] font-mono text-indigo-400 uppercase">Live Simulation</div></div>}
                  {generatedImageUrl && !generatedVideoUrl && <div className="mb-8 relative"><img src={generatedImageUrl} alt="Visual" className="w-full rounded-xl border border-white/10 shadow-2xl" /><div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent rounded-xl" /></div>}
                  <div className="prose prose-invert max-w-none text-slate-300 font-light text-lg leading-relaxed whitespace-pre-wrap">{result.text}</div>
                  {result.sources.length > 0 && (
                    <div className="mt-12 pt-8 border-t border-white/5">
                      <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-6 flex items-center">
                        <svg className="w-3 h-3 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.172 13.828a4 4 0 015.656 0l4-4a4 4 0 10-5.656-5.656l-1.102 1.101" /></svg>
                        Intelligence Networking Sources
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {result.sources.map((source, idx) => (
                          <a key={idx} href={source.url} target="_blank" rel="noreferrer" className={`px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest border transition-all flex items-center ${source.type === 'maps' ? 'bg-teal-900/20 text-teal-300 border-teal-500/30 hover:bg-teal-800/40' : 'bg-indigo-900/20 text-indigo-300 border-indigo-500/30 hover:bg-indigo-800/40'}`}>
                            {source.type === 'maps' && <svg className="w-3 h-3 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>}
                            {source.title.length > 30 ? source.title.substring(0, 27) + '...' : source.title}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="h-64 glass rounded-2xl flex flex-col items-center justify-center text-slate-700 border-dashed border-2 border-slate-800/30">
                <p className="text-[10px] font-bold uppercase tracking-[0.4em]">Ready for Orbital Scan</p>
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-8">
          <section className="glass rounded-2xl p-6 border-b border-indigo-500/10">
            <h2 className="text-[10px] font-bold uppercase tracking-widest text-indigo-400 mb-6 flex justify-between items-center">Intelligence Stream <span className="flex space-x-1"><span className="w-1 h-1 bg-indigo-500 rounded-full animate-bounce" /><span className="w-1 h-1 bg-indigo-500 rounded-full animate-bounce delay-100" /><span className="w-1 h-1 bg-indigo-500 rounded-full animate-bounce delay-200" /></span></h2>
            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              {history.map((item, i) => (
                <button key={i} onClick={() => setResult(item)} className="w-full text-left p-4 rounded-xl hover:bg-white/5 transition-all border border-transparent hover:border-white/5 group">
                  <p className="text-xs font-medium text-slate-400 group-hover:text-indigo-300 transition-colors line-clamp-2 leading-relaxed">{item.text.substring(0, 100)}...</p>
                  <span className="text-[9px] font-mono text-slate-600 mt-2 block">{new Date(item.timestamp).toLocaleTimeString()} // LOG_{i}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="glass rounded-2xl p-6 border-l-2 border-teal-500/40">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-teal-400 mb-4 font-mono">Geospatial Telemetry</h3>
            <div className="space-y-3 text-[10px] font-mono text-slate-500">
              <div className="flex justify-between"><span>NAV_STATUS</span><span className={userLocation ? "text-green-500" : "text-yellow-500"}>{userLocation ? "GEO_LOCKED" : "GLOBAL_MODE"}</span></div>
              <div className="flex justify-between"><span>LATITUDE</span><span className="text-slate-300">{userLocation?.lat.toFixed(4) || "0.0000"}</span></div>
              <div className="flex justify-between"><span>LONGITUDE</span><span className="text-slate-300">{userLocation?.lng.toFixed(4) || "0.0000"}</span></div>
              <div className="flex justify-between"><span>MAP_ENGINE</span><span className="text-teal-500">G_MAPS_V2.5</span></div>
            </div>
          </section>

          <section className="bg-indigo-600/5 rounded-2xl p-6 border border-indigo-500/10 space-y-4">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-indigo-300">Quick Deep Dives</h3>
            <div className="grid grid-cols-1 gap-2">
              <button onClick={() => { setIsAnalyticalMode(true); quickSearch("Derive the Delta-V for a return trip from Mars surface to Phobos orbit."); }} className="text-left px-3 py-2 bg-indigo-900/10 rounded-lg text-[9px] text-slate-400 hover:text-indigo-300 transition-all border border-transparent hover:border-indigo-500/20">Analytical: Mars Ascent Physics</button>
              <button onClick={() => { setIsGeospatialMode(true); quickSearch("List all active space launch facilities in Asia."); }} className="text-left px-3 py-2 bg-teal-900/10 rounded-lg text-[9px] text-slate-400 hover:text-teal-300 transition-all border border-transparent hover:border-teal-500/20">Geospatial: Asia Launch Ports</button>
            </div>
          </section>
        </aside>
      </main>
    </div>
  );
};

export default App;
