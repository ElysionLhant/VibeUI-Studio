
import React, { useRef, useEffect } from 'react';
import { LogEntry } from '../types';
import { Minus } from 'lucide-react';

interface TerminalProps {
  logs: LogEntry[];
  isOpen: boolean;
  onToggle: () => void;
  onCommand: (cmd: string) => void;
  mcpFileCount?: number;
}

export const Terminal: React.FC<TerminalProps> = ({ logs, isOpen, onToggle, onCommand, mcpFileCount = 0 }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [input, setInput] = React.useState('');

  useEffect(() => {
    if (scrollRef.current && isOpen) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    onCommand(input);
    setInput('');
  };

  // If closed, return null (parent handles layout reflow)
  if (!isOpen) return null;

  return (
    <div className="h-48 bg-[#012456] border-t border-gray-600 shadow-inner flex flex-col font-mono text-sm transition-all duration-200">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1 bg-[#2d2d2d] text-gray-300 h-7 select-none border-b border-gray-700">
        <div className="flex items-center gap-2">
            <span className="text-xs font-semibold">TERMINAL (VibeUI Internal)</span>
            {mcpFileCount > 0 && (
                <span className="text-[10px] text-blue-200 bg-blue-900/50 px-1 rounded border border-blue-800">
                    Context Active: {mcpFileCount} Files
                </span>
            )}
        </div>
        <div className="flex gap-2">
            <button onClick={onToggle} className="text-gray-400 hover:text-white" title="Close Panel">
                <Minus size={14} />
            </button>
        </div>
      </div>
      
      {/* Body */}
      <div 
        ref={scrollRef} 
        className="flex-1 overflow-y-auto p-2 space-y-0.5 text-gray-100 cursor-text scrollbar-thin scrollbar-thumb-gray-600 bg-[#09090b]"
        onClick={() => inputRef.current?.focus()}
      >
        <div className="text-xs text-gray-500 mb-2">
            Type 'help' for commands. This terminal simulates environment interaction.
        </div>
        
        {logs.map((log, idx) => (
            <div key={idx} className="flex gap-2 break-words text-xs font-mono">
                {log.source === 'USER' && (
                    <div className="flex gap-1 text-white w-full">
                        <span className="text-green-500 min-w-fit font-bold">➜</span>
                        <span>{log.message}</span>
                    </div>
                )}
                {log.source !== 'USER' && (
                     <div className={`w-full flex gap-2 ${
                        log.type === 'error' ? 'text-red-400' : 
                        log.type === 'success' ? 'text-green-400' :
                        log.source === 'MCP' ? 'text-cyan-400' :
                        log.source === 'LLM' ? 'text-yellow-400' : 'text-gray-400'
                     }`}>
                        <span className="text-gray-600 min-w-fit select-none">[{log.source}]</span>
                        <span>{log.message}</span>
                     </div>
                )}
            </div>
        ))}
        
        {/* Active Input Line */}
        <form onSubmit={handleSubmit} className="flex gap-2 mt-1 items-center">
            <span className="text-green-500 min-w-fit text-xs font-bold">➜</span>
            <input 
            ref={inputRef}
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 bg-transparent border-none outline-none text-white caret-blue-500 text-xs font-mono p-0 m-0"
            autoFocus
            autoComplete="off"
            />
        </form>
      </div>
    </div>
  );
};
