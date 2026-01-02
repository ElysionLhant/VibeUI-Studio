
export enum ElementType {
  BUTTON = 'BUTTON',
  INPUT = 'INPUT',
  LABEL = 'LABEL',
  CONTAINER = 'CONTAINER',
  IMAGE = 'IMAGE',
  CHECKBOX = 'CHECKBOX',
  TEXTAREA = 'TEXTAREA',
  SWITCH = 'SWITCH',
  SLIDER = 'SLIDER',
  PROGRESS = 'PROGRESS',
  DROPDOWN = 'DROPDOWN'
}

export interface UIElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  content: string; // Text label or placeholder
  style: string; // Tailwind classes
  props?: Record<string, any>; // Extra properties
  events?: {
    onClick?: string;
    onChange?: string;
    onSubmit?: string;
  };
}

export interface LogEntry {
  timestamp: string;
  source: 'SYSTEM' | 'LLM' | 'USER' | 'MCP';
  message: string;
  type: 'info' | 'success' | 'error' | 'warning';
}

export interface MCPContext {
  filename: string;
  content: string;
}

export type LLMProvider = 'gemini' | 'local';

export interface LLMConfig {
  provider: LLMProvider;
  apiKey: string; 
  baseUrl: string; 
  model: string;
  temperature: number;
  thinkingBudget: number;
}

export interface AppTheme {
  background: string; // e.g., 'bg-gray-950'
  primaryColor: string; // e.g., 'blue'
  gridVisible: boolean;
}
