import React from 'react';
import { DiceRoll } from '../types';
import { DiceIcon } from './icons/DiceIcon';
import { motion } from 'motion/react';
import { Sparkles, AlertCircle, CheckCircle, HelpCircle } from 'lucide-react';

interface DiceRollerProps {
  roll: DiceRoll;
}

export const DiceRoller: React.FC<DiceRollerProps> = ({ roll }) => {
  const score = roll.result;
  
  // Rule categorization
  let tierStyle = 'border-amber-500/30 bg-amber-500/5 text-amber-400';
  let tierLabel = 'Mixed Success';
  let tierIcon = <HelpCircle className="w-4 h-4 text-amber-400 animate-pulse" />;

  if (score >= 20) {
    tierStyle = 'border-yellow-500 bg-yellow-500/10 text-yellow-300 shadow-[0_0_15px_rgba(234,179,8,0.25)]';
    tierLabel = 'Critical Success! ⭐';
    tierIcon = <Sparkles className="w-4 h-4 text-yellow-300 animate-bounce" />;
  } else if (score >= 15) {
    tierStyle = 'border-emerald-500/40 bg-emerald-500/5 text-emerald-400';
    tierLabel = 'Full Success';
    tierIcon = <CheckCircle className="w-4 h-4 text-emerald-400" />;
  } else if (score <= 5) {
    tierStyle = 'border-red-500/40 bg-red-500/5 text-red-400';
    tierLabel = 'Failure / Complication';
    tierIcon = <AlertCircle className="w-4 h-4 text-red-400 animate-shake" />;
  }

  return (
    <motion.div 
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={`my-3 p-4 rounded-2xl border flex items-center justify-between gap-4 transition-all duration-300 ${tierStyle}`}
    >
      <div className="flex items-center gap-4">
        <div className="p-3 bg-white/5 border border-white/10 rounded-xl relative shadow-inner">
          <DiceIcon className="w-7 h-7 text-white/90" />
        </div>
        <div className="flex flex-col">
          <span className="text-[11px] font-bold uppercase tracking-wider text-white/50 font-sans">
            Action Roll · {roll.notation}
          </span>
          <span className="text-xl font-bold tracking-tight text-white font-serif">
            Rolled a {roll.result}
          </span>
        </div>
      </div>

      {/* Outcome Badge */}
      <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-black/40 border border-white/5 text-xs font-semibold tracking-wide shadow-md select-none font-sans">
        {tierIcon}
        <span>{tierLabel}</span>
      </div>
    </motion.div>
  );
};
