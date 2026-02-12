
export enum AppStep {
  INITIAL = 'INITIAL',
  ANALYZING = 'ANALYZING',
  INTERACTIVE_QA = 'INTERACTIVE_QA',
  GENERATING_FINAL = 'GENERATING_FINAL',
  RESULT = 'RESULT'
}

export interface ChatMessage {
  role: 'user' | 'ai';
  content: string;
}

export interface RefinementState {
  originalPrompt: string;
  analysis: string;
  questions: string[];
  currentQuestionIndex: number;
  answers: { question: string; answer: string }[];
  finalPrompt?: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}
