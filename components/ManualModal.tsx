import React from 'react';
import { X, BookOpen, Monitor, Users, Cpu, FileImage, Rss } from 'lucide-react';

interface ManualModalProps {
  onClose: () => void;
}

export const ManualModal: React.FC<ManualModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4 lg:p-12 overflow-y-auto">
      <div className="bg-gray-950 border border-gray-800 rounded-3xl w-full max-w-5xl h-full flex flex-col shadow-2xl relative overflow-hidden">
        
        {/* Header */}
        <div className="flex-none p-6 md:p-8 flex items-center justify-between border-b border-gray-900 sticky top-0 bg-gray-950/90 backdrop-blur z-10">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-amber-500/10 text-amber-500 rounded-2xl border border-amber-500/20 shadow-inner inline-flex items-center justify-center">
              <BookOpen className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-2xl font-bold font-serif text-white leading-tight">Chronicles Manual & Guide</h2>
              <p className="text-sm font-sans tracking-wide text-gray-500">Master the multi-player tabletop storyteller engine</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-3 text-gray-500 hover:text-white bg-gray-900 border border-gray-800 rounded-xl hover:bg-gray-800 transition-colors shadow-sm"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 md:p-10 font-sans text-gray-300 grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-16">
          
          <section className="flex flex-col gap-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-3 uppercase tracking-widest pb-4 border-b border-gray-900">
              <Monitor className="w-5 h-5 text-emerald-400" /> 1. Visuals & Layout
            </h3>
            <p className="text-sm leading-relaxed text-gray-400">
              The interface is divided into the <strong>Left Panel</strong> (Main Chat and Narrative History), the <strong>Center Stage</strong> (Current Scene Illustration and Active Rolls/Checks), and the <strong>Right Control Panel</strong> (where you configure the world, adventurers, and sync logs).
            </p>
            <ul className="text-sm space-y-3 mt-2 text-gray-400">
              <li><strong className="text-gray-200">Scene Illustrations:</strong> As the GM orchestrates the session, cinematic visuals are conjured dynamically based on the active scene.</li>
              <li><strong className="text-gray-200">Ambient Synthesizer:</strong> Use the Header to toggle continuous procedural drone/synth music matching the Tone & Theme of the campaign.</li>
              <li><strong className="text-gray-200">Dice Roller:</strong> The input bar supports GURPS/D&D style <code>notation</code> (e.g. 1d20+3). Rolls will visually calculate and append to the narrative flow.</li>
            </ul>
          </section>

          <section className="flex flex-col gap-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-3 uppercase tracking-widest pb-4 border-b border-gray-900">
              <Users className="w-5 h-5 text-indigo-400" /> 2. Multiplayer Play flow
            </h3>
            <p className="text-sm leading-relaxed text-gray-400">
              You can play solo offline, or with friends over local connection or the web via secure local P2P-equivalent API syncing.
            </p>
            <ul className="text-sm space-y-3 mt-2 text-gray-400">
              <li><strong className="text-gray-200">Hosting:</strong> Click 'Local Co-op' in the header or in the Campaign Lobby panel to <strong>Start Hosting</strong>. This provisions a 4-letter room code.</li>
              <li><strong className="text-gray-200">Joining:</strong> Friends can hit the join URL (e.g. <code>/?room=CODE</code>) or type the 4-letter code in their Lobby panel to connect.</li>
              <li><strong className="text-gray-200">State Sync:</strong> Once connected, everything from dice rolls to new tokens and image generations sync seamlessly. The Host simulates the AI GM, Guests simply pull the state.</li>
              <li><strong className="text-gray-200">Guest Mode:</strong> In Guest Mode, you choose <em className="text-white bg-gray-900 px-1 rounded">which</em> Adventurer you are acting as inside the Campaign Manager panel.</li>
            </ul>
          </section>

          <section className="flex flex-col gap-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-3 uppercase tracking-widest pb-4 border-b border-gray-900">
              <Cpu className="w-5 h-5 text-amber-500" /> 3. Intelligent AI GM & Autopilot
            </h3>
            <p className="text-sm leading-relaxed text-gray-400">
              The core value is the Gemini 3.5 Flash GM, designed not to railroad. It respects boundaries: it never decides player moves, and demands active checks via dynamic dice-prompt overlays!
            </p>
            <ul className="text-sm space-y-3 mt-2 text-gray-400">
              <li><strong className="text-gray-200">Autopilot Companions:</strong> Inside the Adventurer panel, you can toggle characters into <strong>Autopilot mode</strong>. This assigns an independent AI agent to that character to speak and roleplay during their turn! Excellent for populating the party when you are playing alone.</li>
              <li><strong className="text-gray-200">World Forge:</strong> Add elements (like "Arasaka Tower" or "Red Mountain") into the <strong>World Forge registry</strong>. You can click "Deepen Lore" to have the AI write extensive, vivid expansions that permanently enrich the lore registry.</li>
            </ul>
          </section>

          <section className="flex flex-col gap-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-3 uppercase tracking-widest pb-4 border-b border-gray-900">
              <Rss className="w-5 h-5 text-fuchsia-500" /> 4. Saving & PWA
            </h3>
            <p className="text-sm leading-relaxed text-gray-400">
              Don't lose your campaign progress!
            </p>
            <ul className="text-sm space-y-3 mt-2 text-gray-400">
              <li><strong className="text-gray-200">Chronicle Slots:</strong> Head to the Campaign Manager panel to save/load distinct states of the application directly to your browser's persistent internal storage.</li>
              <li><strong className="text-gray-200">Export / Developer API:</strong> For devs, check the bottom panel to pull the live raw JSON tree of the application engine state.</li>
            </ul>
          </section>

        </div>
        
        {/* Footer */}
        <div className="p-6 bg-gray-900/60 border-t border-gray-900 text-center text-xs text-gray-600 uppercase tracking-widest font-bold">
          Empowered by Gemini 3.5 Flash &bull; Designed for Deep Roleplay
        </div>

      </div>
    </div>
  );
};
