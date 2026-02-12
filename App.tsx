
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { AppStep, RefinementState, GroundingSource } from './types';
import { analyzePrompt, generateSuperPrompt, searchExtraContext } from './services/geminiService';
import { StepProgress } from './components/StepProgress';
import { ThinkingIndicator } from './components/ThinkingIndicator';

const App: React.FC = () => {
  const [step, setStep] = useState<AppStep>(AppStep.INITIAL);
  const [promptInput, setPromptInput] = useState('');
  const [refinement, setRefinement] = useState<RefinementState>({
    originalPrompt: '',
    analysis: '',
    questions: [],
    currentQuestionIndex: 0,
    answers: [],
  });
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [groundingInfo, setGroundingInfo] = useState<{ text: string; sources: GroundingSource[] } | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [refinement.currentQuestionIndex, step]);

  const handleInitialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptInput.trim()) return;

    setStep(AppStep.ANALYZING);
    setError(null);
    try {
      const result = await analyzePrompt(promptInput);
      setRefinement({
        originalPrompt: promptInput,
        analysis: result.analysis,
        questions: result.questions,
        currentQuestionIndex: 0,
        answers: [],
      });
      setStep(AppStep.INTERACTIVE_QA);
    } catch (err: any) {
      setError(err.message || 'Failed to analyze prompt');
      setStep(AppStep.INITIAL);
    }
  };

  const handleAnswerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentAnswer.trim()) return;

    const newAnswers = [
      ...refinement.answers,
      { question: refinement.questions[refinement.currentQuestionIndex], answer: currentAnswer }
    ];

    if (refinement.currentQuestionIndex < refinement.questions.length - 1) {
      setRefinement(prev => ({
        ...prev,
        answers: newAnswers,
        currentQuestionIndex: prev.currentQuestionIndex + 1
      }));
      setCurrentAnswer('');
    } else {
      setStep(AppStep.GENERATING_FINAL);
      try {
        const superPrompt = await generateSuperPrompt(refinement.originalPrompt, newAnswers);
        setRefinement(prev => ({
          ...prev,
          answers: newAnswers,
          finalPrompt: superPrompt
        }));
        setStep(AppStep.RESULT);
      } catch (err: any) {
        setError(err.message || 'Failed to generate final prompt');
        setStep(AppStep.INTERACTIVE_QA);
      }
    }
  };

  const handleSearchContext = async () => {
    setIsSearching(true);
    try {
      const data = await searchExtraContext(refinement.originalPrompt);
      setGroundingInfo(data);
    } catch (err) {
      console.error('Search grounding failed', err);
    } finally {
      setIsSearching(false);
    }
  };

  const reset = () => {
    setStep(AppStep.INITIAL);
    setPromptInput('');
    setRefinement({
      originalPrompt: '',
      analysis: '',
      questions: [],
      currentQuestionIndex: 0,
      answers: [],
    });
    setGroundingInfo(null);
    setError(null);
  };

  const copyToClipboard = () => {
    if (refinement.finalPrompt) {
      navigator.clipboard.writeText(refinement.finalPrompt);
      alert('Super Prompt copied to clipboard!');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center py-8 px-4 sm:px-6">
      <header className="text-center mb-12">
        <h1 className="text-4xl sm:text-6xl font-extrabold mb-4 tracking-tight">
          <span className="gradient-text">SuperPrompt</span> Wizard
        </h1>
        <p className="text-slate-400 max-w-lg mx-auto text-lg">
          Transform your simple ideas into expert prompts with AI-guided refinement.
        </p>
      </header>

      <StepProgress currentStep={step} />

      <main className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl transition-all duration-300">
        {error && (
          <div className="bg-red-500/10 border-b border-red-500/50 p-4 text-red-400 text-sm flex justify-between items-center">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="font-bold">✕</button>
          </div>
        )}

        {step === AppStep.INITIAL && (
          <div className="p-8 sm:p-12">
            <h2 className="text-2xl font-bold mb-6">What are you working on?</h2>
            <form onSubmit={handleInitialSubmit} className="space-y-4">
              <textarea
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                placeholder="Enter a simple prompt (e.g., 'Write a story about a cat' or 'Help me build a marketing plan')"
                className="w-full h-40 bg-slate-800 border border-slate-700 rounded-2xl p-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all resize-none"
              />
              <button
                type="submit"
                disabled={!promptInput.trim()}
                className="w-full py-4 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-bold rounded-2xl transition-all shadow-lg hover:shadow-blue-500/25 active:scale-95"
              >
                Let's Upgrade It
              </button>
            </form>
          </div>
        )}

        {step === AppStep.ANALYZING && (
          <ThinkingIndicator message="Analyzing your prompt & identifying gaps..." />
        )}

        {step === AppStep.INTERACTIVE_QA && (
          <div className="p-8 sm:p-12 flex flex-col h-[600px]">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-blue-400">Refining: {refinement.currentQuestionIndex + 1}/{refinement.questions.length}</h2>
              <button 
                onClick={handleSearchContext}
                disabled={isSearching}
                className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-full border border-slate-700 flex items-center gap-2"
              >
                {isSearching ? 'Searching...' : '✨ Get Search Insights'}
              </button>
            </div>

            <div ref={scrollRef} className="flex-1 overflow-y-auto custom-scrollbar space-y-6 pr-2">
              <div className="bg-slate-800/50 p-5 rounded-2xl border border-slate-700/50">
                <p className="text-sm text-slate-400 uppercase tracking-wider mb-2 font-bold">Initial Thought</p>
                <p className="text-slate-200 italic">"{refinement.originalPrompt}"</p>
              </div>

              {groundingInfo && (
                <div className="bg-blue-500/10 p-5 rounded-2xl border border-blue-500/30 animate-in fade-in slide-in-from-bottom-2 duration-500">
                  <p className="text-sm text-blue-400 uppercase tracking-wider mb-2 font-bold">Search Context</p>
                  <p className="text-slate-300 text-sm leading-relaxed mb-4">{groundingInfo.text}</p>
                  <div className="flex flex-wrap gap-2">
                    {groundingInfo.sources.map((src, i) => (
                      <a 
                        key={i} 
                        href={src.uri} 
                        target="_blank" 
                        rel="noreferrer"
                        className="text-[10px] bg-blue-500/20 text-blue-300 px-2 py-1 rounded hover:bg-blue-500/30 transition-colors underline truncate max-w-[150px]"
                      >
                        {src.title}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {refinement.answers.map((qa, idx) => (
                <div key={idx} className="space-y-3 animate-in fade-in duration-300">
                  <div className="flex justify-start">
                    <div className="bg-slate-800 text-slate-200 p-4 rounded-2xl rounded-tl-none max-w-[85%] border border-slate-700">
                      {qa.question}
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <div className="bg-blue-600 text-white p-4 rounded-2xl rounded-tr-none max-w-[85%] shadow-md">
                      {qa.answer}
                    </div>
                  </div>
                </div>
              ))}

              <div className="flex justify-start animate-in fade-in slide-in-from-left-2 duration-500">
                <div className="bg-slate-800 text-slate-200 p-4 rounded-2xl rounded-tl-none max-w-[85%] border border-slate-700 shadow-xl">
                  {refinement.questions[refinement.currentQuestionIndex]}
                </div>
              </div>
            </div>

            <form onSubmit={handleAnswerSubmit} className="mt-8 pt-6 border-t border-slate-800 flex gap-2">
              <input
                type="text"
                value={currentAnswer}
                onChange={(e) => setCurrentAnswer(e.target.value)}
                placeholder="Type your answer..."
                className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
              <button
                type="submit"
                disabled={!currentAnswer.trim()}
                className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 p-3 rounded-xl transition-all"
              >
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </button>
            </form>
          </div>
        )}

        {step === AppStep.GENERATING_FINAL && (
          <ThinkingIndicator message="Gemini 3 Pro is deep-thinking to craft your Super Prompt..." />
        )}

        {step === AppStep.RESULT && (
          <div className="p-8 sm:p-12 animate-in fade-in zoom-in-95 duration-500">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold gradient-text">Your Super Prompt</h2>
              <button 
                onClick={copyToClipboard}
                className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2 rounded-xl border border-slate-700 transition-all active:scale-95"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                </svg>
                Copy
              </button>
            </div>

            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6 mb-8 max-h-[500px] overflow-y-auto custom-scrollbar font-mono text-sm leading-relaxed text-slate-300 whitespace-pre-wrap">
              {refinement.finalPrompt}
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={reset}
                className="flex-1 py-4 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-2xl transition-all border border-slate-700"
              >
                Start New Wizard
              </button>
              <button
                onClick={copyToClipboard}
                className="flex-1 py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-2xl transition-all shadow-lg shadow-blue-500/20"
              >
                Copy & Finish
              </button>
            </div>
          </div>
        )}
      </main>

      <footer className="mt-12 text-slate-600 text-xs text-center max-w-lg">
        Powered by Gemini 3 Pro with Thinking Mode. This tool uses Search Grounding for contextually aware prompt engineering.
      </footer>
    </div>
  );
};

export default App;
