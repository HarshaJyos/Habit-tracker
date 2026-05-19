import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, Sparkles, Brain, Check, ShieldAlert } from 'lucide-react';
import { Routine, Dump } from '../../types';

interface OnboardingFlowProps {
  onComplete: (adhdProfile: string[], firstRoutine: Routine | null, firstDump: string | null) => void;
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({ onComplete }) => {
  const [step, setStep] = useState(1);
  const [selectedChips, setSelectedChips] = useState<string[]>([]);
  const [selectedRoutinePreset, setSelectedRoutinePreset] = useState<string | null>(null);
  const [dumpText, setDumpText] = useState('');
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (step === 4 && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [step]);

  const adhdIssues = [
    'Trouble starting tasks',
    'Forgetting what I planned',
    'Ideas I never act on',
    'Routines I can’t maintain',
    'Everything feels urgent',
    'Low energy, high intent'
  ];

  const handleToggleChip = (chip: string) => {
    setSelectedChips((prev) =>
      prev.includes(chip) ? prev.filter((c) => c !== chip) : [...prev, chip]
    );
  };

  const routinePresets = [
    {
      id: 'morning',
      title: '🌅 Morning Kickstart',
      duration: '10 min',
      steps: [
        { id: 's1', title: 'Drink water', durationSeconds: 60 },
        { id: 's2', title: 'Stretch & clear desk', durationSeconds: 120 },
        { id: 's3', title: 'Review today’s tasks', durationSeconds: 420 }
      ],
      desc: 'Drink water · Stretch · Review today\'s tasks'
    },
    {
      id: 'evening',
      title: '🌙 Evening Wind-down',
      duration: '15 min',
      steps: [
        { id: 's1', title: 'Brain dump', durationSeconds: 300 },
        { id: 's2', title: 'Plan tomorrow’s tasks', durationSeconds: 300 },
        { id: 's3', title: 'Journal entry', durationSeconds: 300 }
      ],
      desc: 'Brain dump · Tomorrow\'s tasks · Journal'
    },
    {
      id: 'focus',
      title: '⚡ Focus Block',
      duration: '25 min',
      steps: [
        { id: 's1', title: 'Single task focus session', durationSeconds: 1500 }
      ],
      desc: 'Single task focus session'
    }
  ];

  const handleNext = () => {
    if (step < 5) {
      setStep(step + 1);
    } else {
      // Build selected routine
      let routine: Routine | null = null;
      if (selectedRoutinePreset && selectedRoutinePreset !== 'custom') {
        const preset = routinePresets.find(p => p.id === selectedRoutinePreset);
        if (preset) {
          routine = {
            id: 'routine-onboarding-' + Date.now(),
            title: preset.title,
            createdAt: Date.now(),
            steps: preset.steps.map(s => ({
              id: s.id + '-' + Date.now(),
              title: s.title,
              durationSeconds: s.durationSeconds
            })),
            color: preset.id === 'morning' ? 'bg-amber-500' : preset.id === 'evening' ? 'bg-[#C7B8EA]' : 'bg-[#5FA8A3]',
            type: 'repeatable'
          };
        }
      }

      onComplete(selectedChips, routine, dumpText.trim() ? dumpText.trim() : null);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] bg-[#2F4858] bg-gradient-to-tr from-[#2F4858] via-[#2F4858] to-[#5FA8A3]/30 flex flex-col justify-between p-6 md:p-12 font-sans select-none overflow-y-auto">
      {/* Top Bar / Navigation */}
      <div className="flex items-center justify-between w-full max-w-4xl mx-auto">
        {step > 1 && step < 5 ? (
          <button
            onClick={handleBack}
            className="flex items-center gap-2 text-[#DDEBE8] hover:text-white transition-all text-sm font-semibold active:scale-95"
          >
            <ArrowLeft size={18} />
            <span>Back</span>
          </button>
        ) : (
          <div className="w-10" />
        )}

        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-loah bg-[#5FA8A3] flex items-center justify-center">
            <span className="text-sm font-black text-white">L</span>
          </div>
          <span className="text-lg font-black tracking-widest text-[#DDEBE8]">LOAH</span>
        </div>
        {step < 5 ? (
          <button
            onClick={() => onComplete([], null, null)}
            className="text-xs font-bold tracking-wider text-[#DDEBE8] hover:text-white transition-all uppercase bg-white/10 hover:bg-white/20 border border-white/20 hover:border-white/30 px-3 py-1.5 rounded-loah active:scale-95"
          >
            Skip
          </button>
        ) : (
          <div className="w-10" />
        )}
      </div>

      {/* Onboarding Cards */}
      <div className="w-full max-w-xl mx-auto my-auto py-8">
        <div className="bg-white rounded-loah-xl shadow-2xl p-6 md:p-10 text-[#2F4858] space-y-6 animate-slide-up border border-white/10">
          
          {/* SCREEN 1: WELCOME */}
          {step === 1 && (
            <div className="space-y-6 text-center py-6">
              <div className="w-20 h-20 mx-auto rounded-2xl bg-[#DDEBE8] flex items-center justify-center border border-[#5FA8A3] shadow-md animate-pulse">
                <Brain size={42} className="text-[#5FA8A3]" />
              </div>
              <div className="space-y-2">
                <h2 className="text-3xl font-black tracking-tight text-[#2F4858]">
                  Welcome to your brain's new home.
                </h2>
                <p className="text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
                  LOAH is designed specifically for standard ADHD wiring. Three quick configurations to optimize the interface defaults. Takes 90 seconds.
                </p>
              </div>
              <button
                onClick={handleNext}
                className="w-full bg-[#2F4858] text-white hover:bg-[#5FA8A3] hover:shadow-md py-4 rounded-loah text-sm font-bold active:scale-95 transition-all duration-150 flex items-center justify-center gap-2"
              >
                <span>Let's get started</span>
                <ChevronRightIcon />
              </button>
            </div>
          )}

          {/* SCREEN 2: ADHD CONTEXT */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="space-y-2 text-center lg:text-left">
                <span className="text-xs font-bold text-[#5FA8A3] uppercase tracking-wide">Step 1 of 3</span>
                <h2 className="text-2xl font-black text-[#2F4858]">How does your ADHD show up?</h2>
                <p className="text-xs text-gray-500">This configures custom daily journaling prompts and interface anchors.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-2">
                {adhdIssues.map((issue) => {
                  const isSelected = selectedChips.includes(issue);
                  return (
                    <button
                      key={issue}
                      onClick={() => handleToggleChip(issue)}
                      className={`text-left p-3.5 rounded-loah border text-sm font-semibold transition-all duration-150 active:scale-[0.98] ${
                        isSelected
                          ? 'border-[#5FA8A3] bg-[#DDEBE8] text-[#2F4858] shadow-sm font-bold'
                          : 'border-gray-200 bg-[#F9FAFB] text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span>{issue}</span>
                        {isSelected && <Check size={16} className="text-[#5FA8A3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col gap-3">
                <button
                  onClick={handleNext}
                  className="w-full bg-[#2F4858] text-white hover:bg-[#5FA8A3] hover:shadow-md py-4 rounded-loah text-sm font-bold active:scale-95 transition-all duration-150"
                >
                  Continue
                </button>
                <button
                  onClick={() => { setSelectedChips([]); handleNext(); }}
                  className="text-xs text-[#5FA8A3] hover:underline text-center py-1 font-semibold"
                >
                  Skip this step
                </button>
              </div>
            </div>
          )}

          {/* SCREEN 3: FIRST ROUTINE */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="space-y-2 text-center lg:text-left">
                <span className="text-xs font-bold text-[#5FA8A3] uppercase tracking-wide">Step 2 of 3</span>
                <h2 className="text-2xl font-black text-[#2F4858]">Build your first routine.</h2>
                <p className="text-xs text-gray-500">Routines help bypass task initiation blockages. Pick one default to pre-populate.</p>
              </div>

              <div className="space-y-3">
                {routinePresets.map((preset) => {
                  const isSelected = selectedRoutinePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      onClick={() => setSelectedRoutinePreset(preset.id)}
                      className={`w-full text-left p-4 rounded-loah border text-sm font-semibold transition-all duration-150 active:scale-[0.99] ${
                        isSelected
                          ? 'border-[#5FA8A3] bg-[#DDEBE8] text-[#2F4858] shadow-sm'
                          : 'border-gray-200 bg-[#F9FAFB] text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-bold text-base">{preset.title}</span>
                        <span className="text-xs font-semibold bg-white/60 px-2 py-0.5 rounded-full border border-gray-200/50">{preset.duration}</span>
                      </div>
                      <p className="text-xs text-gray-500">{preset.desc}</p>
                    </button>
                  );
                })}

                <button
                  onClick={() => setSelectedRoutinePreset('custom')}
                  className={`w-full text-center p-3 rounded-loah border border-dashed text-xs font-bold transition-all duration-150 ${
                    selectedRoutinePreset === 'custom'
                      ? 'border-[#5FA8A3] bg-[#DDEBE8] text-[#2F4858]'
                      : 'border-gray-300 text-gray-500 hover:border-gray-400 bg-white'
                  }`}
                >
                  Build custom routine from scratch
                </button>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  onClick={handleNext}
                  disabled={!selectedRoutinePreset}
                  className="w-full bg-[#2F4858] text-white hover:bg-[#5FA8A3] hover:shadow-md py-4 rounded-loah text-sm font-bold active:scale-95 transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Create Routine
                </button>
                <button
                  onClick={() => { setSelectedRoutinePreset(null); handleNext(); }}
                  className="text-xs text-[#5FA8A3] hover:underline text-center py-1 font-semibold"
                >
                  Skip this step
                </button>
              </div>
            </div>
          )}

          {/* SCREEN 4: FIRST BRAIN DUMP */}
          {step === 4 && (
            <div className="space-y-6">
              <div className="space-y-2 text-center lg:text-left">
                <span className="text-xs font-bold text-[#5FA8A3] uppercase tracking-wide">Step 3 of 3</span>
                <h2 className="text-2xl font-black text-[#2F4858]">What's in your head right now?</h2>
                <p className="text-xs text-gray-500">Unprocessed thoughts create working memory lag. Dump everything now. No sorting required.</p>
              </div>

              <div className="space-y-1">
                <textarea
                  ref={textareaRef}
                  value={dumpText}
                  onChange={(e) => setDumpText(e.target.value)}
                  placeholder="Work stuff, random ideas, worries, tasks, things you're avoiding, anything..."
                  className="w-full h-36 bg-[#F9FAFB] border border-[#E5E7EB] rounded-loah px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#5FA8A3] focus:ring-2 focus:ring-[#5FA8A3]/20 transition-all duration-150 resize-none"
                />
              </div>

              <div className="flex flex-col gap-3">
                <button
                  onClick={handleNext}
                  className="w-full bg-[#2F4858] text-white hover:bg-[#5FA8A3] hover:shadow-md py-4 rounded-loah text-sm font-bold active:scale-95 transition-all duration-150"
                >
                  {dumpText.trim() ? 'Dump it' : 'Continue'}
                </button>
                <button
                  onClick={() => { setDumpText(''); handleNext(); }}
                  className="text-xs text-[#5FA8A3] hover:underline text-center py-1 font-semibold"
                >
                  Skip for now
                </button>
              </div>
            </div>
          )}

          {/* SCREEN 5: DONE */}
          {step === 5 && (
            <div className="space-y-6 text-center py-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-emerald-50 border border-emerald-300 flex items-center justify-center text-emerald-500 shadow-sm">
                <Check size={32} />
              </div>
              
              <div className="space-y-2">
                <h2 className="text-3xl font-black text-[#2F4858]">You're set up! 🎉</h2>
                <p className="text-sm text-gray-500 max-w-sm mx-auto leading-relaxed">
                  Your system profiles are configured and secure offline persistence is online.
                </p>
              </div>

              <div className="p-4 rounded-loah bg-[#F5F7F6] border border-[#E5E7EB] text-left text-xs space-y-2">
                <span className="font-bold text-[#2F4858] block mb-1">Created Assets:</span>
                {selectedRoutinePreset && selectedRoutinePreset !== 'custom' && (
                  <div className="flex items-center gap-2 text-gray-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#5FA8A3]" />
                    <span>Routine: {routinePresets.find(p => p.id === selectedRoutinePreset)?.title}</span>
                  </div>
                )}
                {dumpText.trim() && (
                  <div className="flex items-center gap-2 text-gray-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#FF8A5B]" />
                    <span>Brain Dump: "{dumpText.substring(0, 30)}..."</span>
                  </div>
                )}
                {selectedChips.length > 0 && (
                  <div className="flex items-center gap-2 text-gray-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C7B8EA]" />
                    <span>ADHD profile triggers: {selectedChips.length} active</span>
                  </div>
                )}
              </div>

              <button
                onClick={handleNext}
                className="w-full bg-[#2F4858] text-white hover:bg-[#5FA8A3] hover:shadow-md py-4 rounded-loah text-sm font-bold active:scale-95 transition-all duration-150"
              >
                Go to my Dashboard
              </button>
            </div>
          )}

        </div>
      </div>

      {/* Progress Dots */}
      <div className="flex justify-center gap-2.5 w-full max-w-xs mx-auto pb-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
              i === step ? 'bg-[#5FA8A3] w-6' : 'bg-[#DDEBE8]/30'
            }`}
          />
        ))}
      </div>
    </div>
  );
};

const ChevronRightIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
  </svg>
);
export default OnboardingFlow;
