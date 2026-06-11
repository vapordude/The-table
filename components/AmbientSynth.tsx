import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Music, ShieldAlert } from 'lucide-react';

interface AmbientSynthProps {
  currentTheme: string; // The current storyline tone & theme or prompt
}

export const AmbientSynth: React.FC<AmbientSynthProps> = ({ currentTheme }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.4);
  const [synthType, setSynthType] = useState<'fantasy' | 'scifi' | 'horror' | 'cyberpunk'>('fantasy');
  
  const audioCtxRef = useRef<AudioContext | null>(null);
  const volumeNodeRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  
  // Active sound generator nodes
  const nodesRef = useRef<AudioNode[]>([]);
  const intervalRef = useRef<number | null>(null);

  // Match synthesis theme based on the current active storyline
  useEffect(() => {
    const themeLower = currentTheme.toLowerCase();
    if (themeLower.includes('hacker') || themeLower.includes('neo') || themeLower.includes('cyber')) {
      setSynthType('cyberpunk');
    } else if (themeLower.includes('abyss') || themeLower.includes('horror') || themeLower.includes('salem') || themeLower.includes('eldritch')) {
      setSynthType('horror');
    } else if (themeLower.includes('star') || themeLower.includes('space') || themeLower.includes('odyssey') || themeLower.includes('precursor')) {
      setSynthType('scifi');
    } else {
      setSynthType('fantasy');
    }
  }, [currentTheme]);

  // Restart sound automatically of active preset type if already playing
  useEffect(() => {
    if (isPlaying) {
      stopSynthesis();
      startSynthesis();
    }
    return () => {
      stopSynthesis();
    };
  }, [synthType]);

  // Handle canvas drawing loop for the real-time synthesizer waveform
  useEffect(() => {
    if (!canvasRef.current || !analyserRef.current) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const analyser = analyserRef.current;
    analyser.fftSize = 256;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    const draw = () => {
      animationFrameRef.current = requestAnimationFrame(draw);
      analyser.getByteTimeDomainData(dataArray);
      
      ctx.fillStyle = 'rgba(17, 24, 39, 0.4)'; // Slate matching background with trailing overlay
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      ctx.lineWidth = 1.5;
      // Synthesizer coloring matching active theme
      if (synthType === 'fantasy') ctx.strokeStyle = 'rgba(245, 158, 11, 0.7)'; // Amber
      else if (synthType === 'scifi') ctx.strokeStyle = 'rgba(16, 185, 129, 0.7)'; // Emerald
      else if (synthType === 'horror') ctx.strokeStyle = 'rgba(139, 92, 246, 0.7)'; // Indigo
      else ctx.strokeStyle = 'rgba(236, 72, 153, 0.7)'; // Pink
      
      ctx.beginPath();
      
      const sliceWidth = canvas.width / bufferLength;
      let x = 0;
      
      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0;
        const y = (v * canvas.height) / 2;
        
        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
        
        x += sliceWidth;
      }
      
      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();
    };
    
    draw();
    
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, synthType]);

  const startSynthesis = () => {
    try {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtxClass) return;

      const ctx = new AudioCtxClass();
      audioCtxRef.current = ctx;

      const volumeNode = ctx.createGain();
      volumeNode.gain.setValueAtTime(volume, ctx.currentTime);
      volumeNode.connect(ctx.destination);
      volumeNodeRef.current = volumeNode;

      const analyserNode = ctx.createAnalyser();
      analyserNode.connect(volumeNode);
      analyserRef.current = analyserNode;

      nodesRef.current = [];

      if (synthType === 'fantasy') {
        // --- 🐉 GRIMSPIRE CRAWL / DARK FANTASY SYNTHESIS ---
        // Low minor third drone representing cathedral depths
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();

        osc1.type = 'sawtooth';
        osc1.frequency.setValueAtTime(65.41, ctx.currentTime); // C2

        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(78.43, ctx.currentTime); // G2 fifth

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(180, ctx.currentTime);
        filter.Q.setValueAtTime(4, ctx.currentTime);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(analyserNode);

        osc1.start();
        osc2.start();

        nodesRef.current.push(osc1, osc2, filter);

        // Periodically drip an atmospheric high-frequency note
        let pulseTimer = window.setInterval(() => {
          if (ctx.state === 'closed') return;
          const dripOsc = ctx.createOscillator();
          const dripGain = ctx.createGain();
          const notes = [130.81, 155.56, 196.00, 261.63]; // C3, D#3, G3, C4 minor
          const randNote = notes[Math.floor(Math.random() * notes.length)];

          dripOsc.type = 'sine';
          dripOsc.frequency.setValueAtTime(randNote, ctx.currentTime);

          dripGain.gain.setValueAtTime(0, ctx.currentTime);
          dripGain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 1.0);
          dripGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 3.5);

          dripOsc.connect(dripGain);
          dripGain.connect(analyserNode);
          dripOsc.start();
          
          setTimeout(() => {
            try { dripOsc.stop(); dripOsc.disconnect(); dripGain.disconnect(); } catch(e){}
          }, 4000);
        }, 5000);

        intervalRef.current = pulseTimer as any;

      } else if (synthType === 'scifi') {
        // --- 🚀 STAR ODYSSEY / SPACE OPERA SYNTHESIS ---
        // Engine hum (low sine) + resonance bandpass filter sweeps
        const baseHum = ctx.createOscillator();
        baseHum.type = 'sine';
        baseHum.frequency.setValueAtTime(55, ctx.currentTime); // A1 hum
        baseHum.connect(analyserNode);
        baseHum.start();
        nodesRef.current.push(baseHum);

        // Sweeping white noise thruster
        const bufferSize = ctx.sampleRate * 2;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1;
        }

        const whiteNoise = ctx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        whiteNoise.loop = true;

        const noiseFilter = ctx.createBiquadFilter();
        noiseFilter.type = 'bandpass';
        noiseFilter.frequency.setValueAtTime(140, ctx.currentTime);
        noiseFilter.Q.setValueAtTime(1.5, ctx.currentTime);

        whiteNoise.connect(noiseFilter);
        noiseFilter.connect(analyserNode);
        whiteNoise.start();
        nodesRef.current.push(whiteNoise, noiseFilter);

        // Automate cutoff sweep to simulate sub-space thrusters
        const sweep = () => {
          if (ctx.state === 'closed') return;
          try {
            noiseFilter.frequency.exponentialRampToValueAtTime(Math.random() * 300 + 80, ctx.currentTime + 4.5);
          } catch(e){}
        };
        sweep();
        let sweepTimer = window.setInterval(sweep, 5000);
        intervalRef.current = sweepTimer as any;

      } else if (synthType === 'horror') {
        // --- 🔮 ELDRITCH SALEM / COSMIC HORROR ---
        // Ominous, detuned oscillators creating physical beats, and gothic high-pass pings
        const oscLowL = ctx.createOscillator();
        const oscLowR = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();

        oscLowL.type = 'sawtooth';
        oscLowL.frequency.setValueAtTime(45, ctx.currentTime); // Sub-bass

        oscLowR.type = 'sawtooth';
        oscLowR.frequency.setValueAtTime(48, ctx.currentTime); // Slightly detuned by 3Hz for beating psychoacoustics

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(80, ctx.currentTime);

        oscLowL.connect(filter);
        oscLowR.connect(filter);
        filter.connect(analyserNode);

        oscLowL.start();
        oscLowR.start();
        nodesRef.current.push(oscLowL, oscLowR, filter);

        // Echoing bell resonator at slow intervals
        let bellTimer = window.setInterval(() => {
          if (ctx.state === 'closed') return;
          const generator = ctx.createOscillator();
          const delayNode = ctx.createDelay();
          const delayGain = ctx.createGain();
          const amp = ctx.createGain();

          generator.type = 'triangle';
          generator.frequency.setValueAtTime(220, ctx.currentTime);

          delayNode.delayTime.setValueAtTime(0.4, ctx.currentTime);
          delayGain.gain.setValueAtTime(0.4, ctx.currentTime);

          amp.gain.setValueAtTime(0, ctx.currentTime);
          amp.gain.linearRampToValueAtTime(0.04, ctx.currentTime + 0.1);
          amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 3.0);

          generator.connect(amp);
          amp.connect(analyserNode);

          // Connect feedback loop for organic echo
          amp.connect(delayNode);
          delayNode.connect(delayGain);
          delayGain.connect(delayNode);
          delayGain.connect(analyserNode);

          generator.start();
          setTimeout(() => {
            try { 
              generator.stop(); 
              generator.disconnect(); 
              delayNode.disconnect();
              delayGain.disconnect();
              amp.disconnect();
            } catch(e){}
          }, 5000);
        }, 8000);

        intervalRef.current = bellTimer as any;

      } else {
        // --- 🔌 NEO HEIST / CYBERPUNK ---
        // Rhythmic, filtering gated bassline (100bpm pulsing tech energy)
        const baseOsc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gateGain = ctx.createGain();

        baseOsc.type = 'sawtooth';
        baseOsc.frequency.setValueAtTime(65.41, ctx.currentTime); // C2

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(350, ctx.currentTime);
        filter.Q.setValueAtTime(6, ctx.currentTime);

        baseOsc.connect(filter);
        filter.connect(gateGain);
        gateGain.connect(analyserNode);

        baseOsc.start();
        nodesRef.current.push(baseOsc, filter, gateGain);

        // 100bpm pulsing cyber-gate (300ms intervals)
        let beatsOfCyber = 0;
        let pTimer = window.setInterval(() => {
          if (ctx.state === 'closed') return;
          try {
            beatsOfCyber++;
            const t = ctx.currentTime;
            
            // Pulse envelope
            gateGain.gain.cancelScheduledValues(t);
            gateGain.gain.setValueAtTime(0.1, t);
            gateGain.gain.exponentialRampToValueAtTime(0.7, t + 0.05);
            gateGain.gain.exponentialRampToValueAtTime(0.01, t + 0.28);

            // Shifting filter envelope
            filter.frequency.setValueAtTime(180, t);
            if (beatsOfCyber % 4 === 0) {
              filter.frequency.exponentialRampToValueAtTime(800, t + 0.1);
            } else {
              filter.frequency.exponentialRampToValueAtTime(320, t + 0.1);
            }
          } catch(e){}
        }, 300);

        intervalRef.current = pTimer as any;
      }

      setIsPlaying(true);
    } catch (e) {
      console.error("Failed to boot Web Audio Synthesizer:", e);
    }
  };

  const stopSynthesis = () => {
    try {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }

      nodesRef.current.forEach(node => {
        try { (node as any).stop(); } catch(e){}
        try { node.disconnect(); } catch(e){}
      });
      nodesRef.current = [];

      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
      setIsPlaying(false);
    } catch(e) {}
  };

  const togglePlayback = () => {
    if (isPlaying) {
      stopSynthesis();
    } else {
      startSynthesis();
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (volumeNodeRef.current && audioCtxRef.current) {
      volumeNodeRef.current.gain.setValueAtTime(val, audioCtxRef.current.currentTime);
    }
  };

  const getThemeBadgeColor = () => {
    switch (synthType) {
      case 'fantasy': return 'text-amber-500 border-amber-900/30 bg-amber-950/25';
      case 'scifi': return 'text-emerald-500 border-emerald-900/30 bg-emerald-950/25';
      case 'horror': return 'text-violet-500 border-violet-900/30 bg-violet-950/25';
      case 'cyberpunk': return 'text-pink-500 border-pink-900/30 bg-pink-950/25';
    }
  };

  const getThemeTitle = () => {
    switch (synthType) {
      case 'fantasy': return 'Fantasy Sulphur Deep';
      case 'scifi': return 'Kepler Standby Core';
      case 'horror': return 'Salem Beacon Call';
      case 'cyberpunk': return 'Retro Grid Highway';
    }
  };

  return (
    <div id="ambient-drone" className="flex items-center gap-4 py-2 px-3.5 rounded-xl border border-gray-700 bg-gray-900/90 shadow-lg backdrop-blur-sm select-none">
      <div className="flex items-center gap-2">
        <button
          onClick={togglePlayback}
          className={`p-2.5 rounded-lg border transition-all ${
            isPlaying 
              ? 'bg-amber-500/10 border-amber-500/40 text-amber-500 hover:bg-amber-500/20 active:scale-95' 
              : 'bg-gray-800 border-gray-700 text-gray-400 hover:text-gray-200 hover:bg-gray-700 active:scale-95'
          }`}
          title={isPlaying ? "Mute Ambient Synth" : "Play Procedural Ambient Synth"}
        >
          {isPlaying ? <Volume2 className="w-4 h-4 animate-pulse" /> : <VolumeX className="w-4 h-4" />}
        </button>
        
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold tracking-wider text-gray-400 uppercase font-mono">Ambient Synth</span>
            <div className={`px-1.5 py-0.5 text-[9px] font-mono border rounded-full font-semibold uppercase tracking-tight ${getThemeBadgeColor()}`}>
              {getThemeTitle()}
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <input
              type="range"
              min="0"
              max="0.8"
              step="0.05"
              value={volume}
              onChange={handleVolumeChange}
              className="w-16 h-1 rounded-lg bg-gray-700 appearance-none cursor-pointer focus:outline-none accent-amber-500"
              title="Synth Volume"
            />
            <span className="text-[9px] font-bold text-gray-500 font-mono">{(volume * 125).toFixed(0)}%</span>
          </div>
        </div>
      </div>

      <div className="relative w-24 h-8 rounded-lg overflow-hidden border border-gray-800 bg-gray-950">
        <canvas 
          ref={canvasRef} 
          width={96} 
          height={32} 
          className="w-full h-full block"
        />
        {!isPlaying && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-950/80">
            <Music className="w-3 h-3 text-gray-600 mr-1" />
            <span className="text-[8.5px] font-semibold text-gray-500 font-mono uppercase tracking-tight">Offline</span>
          </div>
        )}
      </div>
    </div>
  );
};
