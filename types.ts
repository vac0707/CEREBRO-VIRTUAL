
export interface Message {
  id: string;
  role: 'user' | 'brain';
  content: string;
  imageUrl?: string;
  timestamp: number;
}

export interface Node {
  id: string;
  label: string;
  group: number;
  val: number;
}

export interface Link {
  source: string;
  target: string;
}

export interface BrainState {
  isThinking: boolean;
  isSpeaking: boolean;
  activityLevel: number; // 0 to 1
  activeNodes: string[];
}
