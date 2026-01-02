import React, { useState, useEffect } from 'react';
import { X, Server, RefreshCw, Key, Zap, Thermometer, Cpu, Command } from 'lucide-react';
import { LLMConfig } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: LLMConfig;
  setConfig: (config: LLMConfig) => void;
}

const PRESETS = [
  { id: 'ollama', name: 'Ollama', icon: '🦙', baseUrl: 'http://localhost:11434/v1', provider: 'local', requiresKey: false },
  { id: 'lmstudio', name: 'LM Studio', icon: '💻', baseUrl: 'http://localhost:1234/v1', provider: 'local', requiresKey: false },
  { id: 'custom', name: 'Custom / OpenAI', icon: '🌐', baseUrl: '', provider: 'local', requiresKey: true },
  { id: 'gemini', name: 'Google Gemini', icon: '✨', baseUrl: 'Native SDK', provider: 'gemini', requiresKey: true },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, config, setConfig }) => {
  const [isScanning, setIsScanning] = useState(false);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [scanMessage, setScanMessage] = useState('');

  // Auto-scan on mount if local
  useEffect(() => {
    if (isOpen && config.provider === 'local' && config.baseUrl.includes('localhost')) {
        performScan(config.baseUrl);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const performScan = async (urlOverride?: string) => {
    const baseUrlToUse = urlOverride || config.baseUrl;
    if (!baseUrlToUse || baseUrlToUse === 'Native SDK') return;

    setIsScanning(true);
    setScanMessage('');
    
    try {
      // Standard OpenAI /v1/models endpoint
      const url = `${baseUrlToUse.replace(/\/+$/, '')}/models`;
      const headers: Record<string, string> = {};
      if (config.apiKey) {
          headers['Authorization'] = `Bearer ${config.apiKey}`;
      }
      
      const res = await fetch(url, { headers });
      
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      
      const data = await res.json();
      const models = Array.isArray(data.data) ? data.data.map((m: any) => m.id) : [];
      
      if (models.length > 0) {
        setAvailableModels(models);
        setScanMessage(`Found ${models.length} models.`);
      } else {
        setScanMessage('Connected, but no models listed.');
      }
    } catch (e: any) {
      setScanMessage(`Connection failed: ${e.message}`);
    } finally {
      setIsScanning(false);
    }
  };

  const applyPreset = (presetId: string) => {
    const preset = PRESETS.find(p => p.id === presetId);
    if (preset) {
        const baseConfig: LLMConfig = {
            ...config,
            baseUrl: preset.baseUrl, // Empty for custom, lets user type
            provider: preset.provider as 'gemini' | 'local',
            model: '', 
            apiKey: preset.requiresKey ? config.apiKey : '', 
        };

        if (preset.provider === 'local') {
            setConfig(baseConfig);
            if (preset.baseUrl) {
                performScan(preset.baseUrl);
            }
        } else {
            setAvailableModels(['gemini-3-flash-preview', 'gemini-3-pro-preview', 'gemini-2.0-flash-thinking-exp']);
            setConfig({ ...baseConfig, model: 'gemini-3-flash-preview' });
        }
    }
  };

  // Determine placeholder based on current context
  const isLocalhost = config.baseUrl.includes('localhost') || config.baseUrl.includes('127.0.0.1');

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center animate-fade-in p-4">
      <div className="bg-[#18181b] border border-gray-800 rounded-xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center bg-[#27272a]">
          <div className="flex items-center gap-2 text-white">
            <Command size={18} className="text-gray-400" />
            <h2 className="text-md font-semibold tracking-wide">Model Configuration</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-8">
          
          {/* 1. Presets */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Quick Connect</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {PRESETS.map(p => (
                    <button
                        key={p.id}
                        onClick={() => applyPreset(p.id)}
                        className={`flex flex-col items-center justify-center py-3 rounded-lg border transition-all ${
                            (p.provider === 'gemini' && config.provider === 'gemini') || (p.provider === 'local' && config.baseUrl === p.baseUrl && p.baseUrl !== '')
                            ? 'bg-blue-900/20 border-blue-500/50 text-blue-200' 
                            : 'bg-[#27272a] border-transparent hover:bg-[#3f3f46] text-gray-400 hover:text-gray-200'
                        }`}
                    >
                        <span className="text-xl mb-1">{p.icon}</span>
                        <span className="text-[10px] font-medium">{p.name}</span>
                    </button>
                ))}
            </div>
          </div>

          {/* 2. Connection Settings */}
          <div className="space-y-4">
            <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                <Server size={12} /> Connection Details
            </label>
            
            <div className="space-y-3">
                {/* Protocol Selector (Hidden visual logic, displayed as dropdown) */}
                <div className="grid grid-cols-1 gap-3">
                    <div className="relative">
                        <label className="text-[10px] text-gray-400 absolute left-3 top-2">Base URL / Endpoint</label>
                        <input 
                            type="text" 
                            value={config.baseUrl}
                            onChange={(e) => setConfig({...config, baseUrl: e.target.value, provider: 'local'})} // Switching URL manually implies local/custom
                            disabled={config.provider === 'gemini'}
                            className={`w-full bg-[#09090b] border ${config.provider === 'gemini' ? 'border-gray-800 text-gray-500 cursor-not-allowed' : 'border-gray-700 text-white focus:border-blue-500'} rounded-lg pt-7 pb-2 px-3 text-sm font-mono outline-none transition-colors`}
                            placeholder="https://api.openai.com/v1"
                        />
                        {config.provider === 'gemini' && (
                            <div className="absolute right-3 top-3 text-[10px] bg-blue-900 text-blue-200 px-2 py-0.5 rounded">
                                Native Protocol
                            </div>
                        )}
                    </div>

                    <div className="relative">
                        <label className="text-[10px] text-gray-400 absolute left-3 top-2">API Key</label>
                        <input 
                            type="password" 
                            value={config.apiKey}
                            onChange={(e) => setConfig({...config, apiKey: e.target.value})}
                            className="w-full bg-[#09090b] border border-gray-700 rounded-lg pt-7 pb-2 px-3 text-sm text-white focus:border-blue-500 outline-none transition-colors"
                            placeholder={isLocalhost ? "Optional for Local LLMs" : "sk-..."}
                        />
                        <div className="absolute right-3 top-3 text-gray-600">
                            <Key size={14} />
                        </div>
                    </div>
                </div>
            </div>
          </div>

          {/* 3. Model Selection */}
          <div className="space-y-4">
             <div className="flex justify-between items-end">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                    <Cpu size={12} /> Model Selection
                </label>
                {config.provider === 'local' && (
                    <button 
                        onClick={() => performScan()} 
                        disabled={isScanning}
                        className="text-[10px] flex items-center gap-1 text-blue-400 hover:text-blue-300"
                    >
                        <RefreshCw size={10} className={isScanning ? "animate-spin" : ""} />
                        {isScanning ? 'Scanning...' : 'Refresh Models'}
                    </button>
                )}
             </div>

             <div className="relative">
                <input 
                    type="text" 
                    value={config.model}
                    onChange={(e) => setConfig({...config, model: e.target.value})}
                    list="detected-models"
                    className="w-full bg-[#09090b] border border-gray-700 rounded-lg py-2 px-3 text-sm text-white focus:border-blue-500 outline-none placeholder-gray-600"
                    placeholder={config.provider === 'gemini' ? "gemini-3-flash-preview" : "gpt-4o, deepseek-chat, llama3..."}
                />
                <datalist id="detected-models">
                    {availableModels.map(m => <option key={m} value={m} />)}
                </datalist>
                
                {scanMessage && (
                    <div className={`mt-2 text-[10px] ${scanMessage.includes('failed') ? 'text-red-400' : 'text-green-400'}`}>
                        {scanMessage}
                    </div>
                )}
             </div>
          </div>

          {/* 4. Parameters */}
          <div className="space-y-4 pt-4 border-t border-gray-800">
             <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                    <div className="flex justify-between">
                        <label className="text-[10px] text-gray-400 flex items-center gap-1"><Thermometer size={10}/> Temperature</label>
                        <span className="text-[10px] text-gray-500">{config.temperature}</span>
                    </div>
                    <input
                        type="range" min="0" max="2" step="0.1"
                        value={config.temperature}
                        onChange={(e) => setConfig({ ...config, temperature: parseFloat(e.target.value) })}
                        className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-gray-200"
                    />
                </div>
                <div className="space-y-2">
                    <div className="flex justify-between">
                        <label className="text-[10px] text-gray-400 flex items-center gap-1"><Zap size={10}/> Max Tokens / Budget</label>
                        <span className="text-[10px] text-gray-500">{config.thinkingBudget}</span>
                    </div>
                     <input
                        type="range" min="0" max="8192" step="128"
                        value={config.thinkingBudget}
                        onChange={(e) => setConfig({ ...config, thinkingBudget: parseInt(e.target.value) })}
                        className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                    />
                </div>
             </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 bg-[#27272a] border-t border-gray-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-white text-black hover:bg-gray-200 rounded-lg text-sm font-semibold transition-colors"
          >
            Save Configuration
          </button>
        </div>
      </div>
    </div>
  );
};
