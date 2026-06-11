import React, { useState, useRef, useEffect } from 'react';
import { Camera, RefreshCcw, Wand2, UserPlus, Image as ImageIcon, Sparkles, X, Brain } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PlayerAttributes } from '../types';

interface CharacterCreatorModalProps {
  onAddPlayer: (
    name: string,
    playerClass?: string,
    hpMax?: number,
    attributes?: PlayerAttributes,
    notes?: string,
    inventory?: string[],
    isAiCompanion?: boolean,
    avatarUrl?: string
  ) => void;
  onClose: () => void;
  artStyle: string;
}

export const CharacterCreatorModal: React.FC<CharacterCreatorModalProps> = ({ onAddPlayer, onClose, artStyle }) => {
  const [tab, setTab] = useState<'manual' | 'camera'>('manual');
  const [step, setStep] = useState<'input' | 'processing' | 'review'>('input');
  
  // Character Data
  const [addName, setAddName] = useState('');
  const [addClass, setAddClass] = useState('Rogue');
  const [addStr, setAddStr] = useState(10);
  const [addDex, setAddDex] = useState(10);
  const [addInt, setAddInt] = useState(10);
  const [addCha, setAddCha] = useState(10);
  const [addNotes, setAddNotes] = useState('');
  const [portraitPrompt, setPortraitPrompt] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>();
  const [isAiCompanion, setIsAiCompanion] = useState(false);

  // Status
  const [statusMsg, setStatusMsg] = useState('');

  // Video stuff
  const videoRef = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  useEffect(() => {
    if (tab === 'camera' && step === 'input') {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
  }, [tab, step]);

  const startCamera = async () => {
    try {
      const ms = await navigator.mediaDevices.getUserMedia({ video: true });
      setStream(ms);
      if (videoRef.current) {
        videoRef.current.srcObject = ms;
      }
    } catch (err) {
      console.error("Camera error:", err);
      setStatusMsg("Oops, could not connect to camera.");
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      setStream(null);
    }
  };

  const captureAndDerive = async () => {
    if (!videoRef.current) return;
    setStatusMsg('Analyzing photo via Gemini 2.0 Flash...');
    setStep('processing');
    
    try {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(videoRef.current, 0, 0);
      const b64 = canvas.toDataURL('image/jpeg', 0.8);

      const res = await fetch('/api/derive-character', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: b64 })
      });
      const data = await res.json();
      
      if (data) {
        setAddName(data.name || 'Hero');
        setAddClass(data.class || 'Adventurer');
        setAddStr(data.attributes?.strength || 10);
        setAddDex(data.attributes?.dexterity || 10);
        setAddInt(data.attributes?.intelligence || 10);
        setAddCha(data.attributes?.charisma || 10);
        setAddNotes(data.notes || '');
        setPortraitPrompt(data.portraitPrompt || '');
      }

      setStatusMsg('Crafting character portrait using Imagen 3...');
      
      const genRes = await fetch('/api/generate-portrait', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: data.portraitPrompt || 'Fantasy RPG character', artStyle })
      });
      const genData = await genRes.json();
      if (genData.url) {
        setAvatarUrl(genData.url);
      }
      
      setStatusMsg('');
      setStep('review');

    } catch (err) {
      console.error(err);
      setStatusMsg('Error deriving character');
      setStep('input');
    }
  };

  const generateFromText = async () => {
    setStatusMsg('Generating character portrait from prompt...');
    setStep('processing');
    try {
      const genRes = await fetch('/api/generate-portrait', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: portraitPrompt || `${addName} the ${addClass}, ${addNotes}`, artStyle })
      });
      const genData = await genRes.json();
      if (genData.url) {
        setAvatarUrl(genData.url);
      }
      setStep('review');
    } catch (err) {
      console.error(err);
      setStatusMsg('Error generating portrait');
      setStep('input');
    }
  };

  const finalizeCharacter = () => {
    onAddPlayer(
      addName || 'Unknown Hero',
      addClass || 'Adventurer',
      15, // hpMax
      { strength: addStr, dexterity: addDex, intelligence: addInt, charisma: addCha },
      addNotes,
      [], // no starting items for simplicity
      isAiCompanion,
      avatarUrl
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm select-none">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-2xl bg-gray-950 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-900 bg-gray-900/40">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-lg">
              <Sparkles className="w-4 h-4" />
            </div>
            <h2 className="font-serif font-bold text-lg text-white">Character Forge</h2>
          </div>
          <button onClick={onClose} className="p-1 text-gray-500 hover:text-gray-300 hover:bg-gray-800 rounded-md transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
          {step === 'processing' && (
            <div className="flex flex-col items-center justify-center h-64 gap-4">
              <div className="relative">
                 <div className="absolute inset-0 rounded-full border-2 border-t-amber-500 border-r-transparent border-b-transparent border-l-transparent w-12 h-12 animate-spin" />
                 <Brain className="w-6 h-6 text-amber-500 animate-pulse m-3" />
              </div>
              <p className="font-serif italic text-amber-400">{statusMsg}</p>
            </div>
          )}

          {step === 'input' && (
            <div className="flex flex-col gap-6">
              
              {/* Tab selector */}
              <div className="flex border border-gray-800 rounded-xl overflow-hidden p-1 bg-gray-900/50">
                <button
                  onClick={() => setTab('manual')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-semibold rounded-lg transition-all ${tab === 'manual' ? 'bg-amber-500/15 text-amber-500 shadow-sm border border-amber-500/30' : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/50'}`}
                >
                  <Wand2 className="w-4 h-4" /> Describe
                </button>
                <button
                  onClick={() => setTab('camera')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-semibold rounded-lg transition-all ${tab === 'camera' ? 'bg-emerald-500/15 text-emerald-500 shadow-sm border border-emerald-500/30' : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/50'}`}
                >
                  <Camera className="w-4 h-4" /> Camera Derive
                </button>
              </div>

              {tab === 'camera' && (
                <div className="flex flex-col gap-3">
                  <div className="aspect-video w-full bg-black rounded-xl overflow-hidden border border-gray-800 relative flex items-center justify-center">
                    {stream ? (
                      <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover transform scale-x-[-1]" />
                    ) : (
                      <p className="text-gray-600 font-serif italic text-sm">Requesting camera access...</p>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 text-center">We will use Gemini 2.0 Flash to analyze your camera feed and derive your character stats, class, and portrait.</p>
                  <button 
                    onClick={captureAndDerive}
                    disabled={!stream}
                    className="mt-2 py-3 w-full rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-gray-950 font-bold uppercase tracking-wider disabled:opacity-50 transition-all hover:scale-[1.01] flex items-center justify-center gap-2"
                  >
                    <RefreshCcw className="w-4 h-4" /> Analyze & Generate Character
                  </button>
                </div>
              )}

              {tab === 'manual' && (
                <div className="flex flex-col gap-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold uppercase text-gray-500 tracking-wider">Name</label>
                      <input 
                        className="w-full bg-gray-900 border border-gray-800 p-2 text-sm rounded-lg text-white font-serif mt-1 focus:outline-none focus:border-amber-500/50" 
                        value={addName} onChange={e => setAddName(e.target.value)} placeholder="e.g. Grom" 
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-gray-500 tracking-wider">Class</label>
                      <input 
                        className="w-full bg-gray-900 border border-gray-800 p-2 text-sm rounded-lg text-white font-serif mt-1 focus:outline-none focus:border-amber-500/50" 
                        value={addClass} onChange={e => setAddClass(e.target.value)} placeholder="e.g. Paladin" 
                      />
                    </div>
                  </div>

                  <div>
                     <label className="text-[10px] font-bold uppercase text-gray-500 tracking-wider">Lore & Background</label>
                     <textarea 
                        className="w-full h-20 bg-gray-900 border border-gray-800 p-2 text-sm rounded-lg text-white font-serif mt-1 focus:outline-none focus:border-amber-500/50" 
                        value={addNotes} onChange={e => setAddNotes(e.target.value)} placeholder="A mysterious wanderer from the eastern peaks..."
                     />
                  </div>

                  <div>
                     <label className="text-[10px] font-bold uppercase text-gray-500 tracking-wider">Visual Portrait Prompt (Diffusion)</label>
                     <textarea 
                        className="w-full h-16 bg-gray-900 border border-gray-800 p-2 text-sm rounded-lg text-white font-serif mt-1 focus:outline-none focus:border-amber-500/50" 
                        value={portraitPrompt} onChange={e => setPortraitPrompt(e.target.value)} placeholder="A rugged mountain warrior with a scar, cinematic, dramatic lighting"
                     />
                  </div>

                  <button 
                    onClick={generateFromText}
                    disabled={!addName || (!addNotes && !portraitPrompt)}
                    className="mt-2 py-3 w-full rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-gray-950 font-bold uppercase tracking-wider disabled:opacity-50 transition-all hover:scale-[1.01] flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(245,158,11,0.2)]"
                  >
                    <Wand2 className="w-4 h-4" /> Forge Character
                  </button>
                </div>
              )}
            </div>
          )}

          {step === 'review' && (
            <div className="flex flex-col gap-5 animate-fade-in">
              <div className="flex flex-col md:flex-row gap-5 items-start">
                {/* Visual Avatar */}
                <div className="w-full md:w-1/3 aspect-square rounded-2xl overflow-hidden border-2 border-gray-800 relative bg-gray-900">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="Portrait" className="w-full h-full object-cover shadow-inner" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-gray-600">
                      <ImageIcon className="w-10 h-10 mb-2 opacity-50" />
                      <span className="text-xs uppercase font-bold tracking-widest">No Portrait</span>
                    </div>
                  )}
                </div>
                
                {/* Stats & Identity */}
                <div className="w-full md:w-2/3 flex flex-col gap-4">
                   <div className="flex flex-col">
                      <h3 className="text-3xl font-serif font-bold text-amber-500">{addName}</h3>
                      <span className="text-sm font-sans tracking-widest uppercase text-gray-400">{addClass}</span>
                   </div>

                   <div className="grid grid-cols-4 gap-2 border border-gray-800 bg-gray-900/50 rounded-xl p-3">
                      <StatCtrl label="STR" v={addStr} setV={setAddStr} />
                      <StatCtrl label="DEX" v={addDex} setV={setAddDex} />
                      <StatCtrl label="INT" v={addInt} setV={setAddInt} />
                      <StatCtrl label="CHA" v={addCha} setV={setAddCha} />
                   </div>

                   <div>
                     <label className="text-[10px] font-bold uppercase text-gray-500 tracking-wider">Background</label>
                     <textarea 
                        className="w-full h-20 bg-gray-900 border border-gray-800 p-2 text-xs rounded-lg text-gray-300 font-serif mt-1 focus:outline-none focus:border-amber-500/50 custom-scrollbar" 
                        value={addNotes} onChange={e => setAddNotes(e.target.value)}
                     />
                   </div>

                   <label className="flex items-center gap-2 cursor-pointer mt-2 text-sm text-gray-300">
                      <input 
                        type="checkbox" 
                        checked={isAiCompanion} 
                        onChange={e => setIsAiCompanion(e.target.checked)} 
                        className="w-4 h-4 rounded bg-gray-900 border-gray-700 text-amber-500 focus:ring-amber-500"
                      />
                      Make this an AI-controlled Companion
                   </label>
                </div>
              </div>

              <button 
                onClick={finalizeCharacter}
                className="py-3.5 w-full rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-gray-950 font-bold uppercase tracking-widest transition-all hover:scale-[1.01] flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(245,158,11,0.25)] mt-4"
              >
                <UserPlus className="w-5 h-5" /> Enroll to Campaign
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

const StatCtrl = ({ label, v, setV }: { label: string, v: number, setV: (v: number) => void }) => (
  <div className="flex flex-col items-center">
    <span className="text-[9px] font-bold text-gray-500">{label}</span>
    <div className="flex items-center gap-1 mt-1">
      <button onClick={() => setV(Math.max(1, v - 1))} className="w-5 h-5 rounded bg-gray-800 text-gray-400 hover:text-amber-500 flex items-center justify-center transition-colors">-</button>
      <span className="text-sm font-bold w-5 text-center text-white">{v}</span>
      <button onClick={() => setV(v + 1)} className="w-5 h-5 rounded bg-gray-800 text-gray-400 hover:text-amber-500 flex items-center justify-center transition-colors">+</button>
    </div>
  </div>
);
