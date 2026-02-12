
import React from 'react';
import { AppStep } from '../types';

interface StepProgressProps {
  currentStep: AppStep;
}

const steps = [
  { id: AppStep.INITIAL, label: 'Start' },
  { id: AppStep.INTERACTIVE_QA, label: 'Refine' },
  { id: AppStep.RESULT, label: 'Super Prompt' }
];

export const StepProgress: React.FC<StepProgressProps> = ({ currentStep }) => {
  const getStepIndex = (step: AppStep) => {
    if (step === AppStep.INITIAL || step === AppStep.ANALYZING) return 0;
    if (step === AppStep.INTERACTIVE_QA) return 1;
    return 2;
  };

  const currentIndex = getStepIndex(currentStep);

  return (
    <div className="flex items-center justify-between w-full max-w-md mx-auto mb-12 px-4">
      {steps.map((step, idx) => (
        <React.Fragment key={step.id}>
          <div className="flex flex-col items-center">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-500 ${
              idx <= currentIndex ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-700 text-slate-500'
            }`}>
              {idx + 1}
            </div>
            <span className={`text-xs mt-2 font-medium ${idx <= currentIndex ? 'text-blue-400' : 'text-slate-500'}`}>
              {step.label}
            </span>
          </div>
          {idx < steps.length - 1 && (
            <div className={`flex-1 h-[2px] mb-6 transition-all duration-500 ${
              idx < currentIndex ? 'bg-blue-600' : 'bg-slate-700'
            }`} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
};
