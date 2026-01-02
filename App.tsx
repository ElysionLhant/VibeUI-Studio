
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { ElementType, UIElement, LogEntry, MCPContext, LLMConfig, AppTheme } from './types';
import { generateLayout, generateCodeExport, generateWebExport } from './services/geminiService';
import { Terminal } from './components/Terminal';
import { ElementNode } from './components/ElementNode';
import { PropertyPanel } from './components/PropertyPanel';
import { SettingsModal } from './components/SettingsModal';
import { TopBar } from './components/TopBar';
import { CodePreviewModal } from './components/CodePreviewModal'; 
import { 
  Bot, 
  MousePointer2, 
  Square,
  Type,
  CheckSquare,
  Sliders,
  ToggleLeft,
  FileText,
  Layout as LayoutIcon,
  Send,
  Image as ImageIcon
} from 'lucide-react';

const INITIAL_LOGS: LogEntry[] = [
  { timestamp: new Date().toLocaleTimeString(), source: 'SYSTEM', message: 'VibeUI Studio ready.', type: 'info' },
  { timestamp: new Date().toLocaleTimeString(), source: 'SYSTEM', message: 'Canvas is ready.', type: 'info' },
];

const DEFAULT_LLM_CONFIG: LLMConfig = {
  provider: 'local', // Default to generic protocol
  apiKey: '', 
  baseUrl: 'http://localhost:11434/v1', 
  model: 'llama3',
  temperature: 0.7,
  thinkingBudget: 0,
};

export default function App() {
  const [elements, setElements] = useState<UIElement[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>(INITIAL_LOGS);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [mcpFiles, setMcpFiles] = useState<MCPContext[]>([]);
  const [dragTool, setDragTool] = useState<ElementType | 'SELECT'>('SELECT');
  
  // File System Handles
  const [fileHandle, setFileHandle] = useState<any>(null); // The specific JSON file handle
  const [projectHandle, setProjectHandle] = useState<any>(null); // The root folder handle
  
  const [autoSave, setAutoSave] = useState(false);
  const [autoWatch, setAutoWatch] = useState(false);
  const lastSavedContent = useRef<string>('');
  
  // Code Preview State
  const [showCodePreview, setShowCodePreview] = useState(false);
  const [previewCode, setPreviewCode] = useState('');
  const [previewLang, setPreviewLang] = useState('python');
  
  const [appTheme, setAppTheme] = useState<AppTheme>({
    background: '#ffffff', 
    primaryColor: 'blue',
    gridVisible: true,
  });

  const [showSettings, setShowSettings] = useState(false);
  const [llmConfig, setLlmConfig] = useState<LLMConfig>(DEFAULT_LLM_CONFIG);

  const addLog = (source: LogEntry['source'], message: string, type: LogEntry['type'] = 'info') => {
    setLogs(prev => [...prev, { timestamp: new Date().toLocaleTimeString(), source, message, type }]);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '`' && !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        setIsTerminalOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // --- File System Sync Logic ---
  
  const connectLocalFile = async () => {
    try {
      // @ts-ignore - File System Access API
      const [handle] = await window.showOpenFilePicker({
        types: [{ description: 'JSON State File', accept: { 'application/json': ['.json'] } }],
        multiple: false,
        startIn: projectHandle || undefined // Start in project folder if available
      });
      setFileHandle(handle);
      addLog('SYSTEM', `Linked to local file: ${handle.name}`, 'success');
      
      // Initial load
      await loadFromFile(handle);
    } catch (e: any) {
      if (e.name !== 'AbortError') {
         addLog('SYSTEM', `Failed to link file: ${e.message}`, 'error');
      }
    }
  };

  const createLocalFile = async () => {
    try {
      // @ts-ignore - File System Access API
      const handle = await window.showSaveFilePicker({
        types: [{ description: 'JSON State File', accept: { 'application/json': ['.json'] } }],
        suggestedName: 'vibeui_state.json',
        startIn: projectHandle || undefined // Start in project folder if available
      });
      setFileHandle(handle);
      addLog('SYSTEM', `Created local file: ${handle.name}`, 'success');
      
      // Initial save to populate the file
      await saveToFile(handle, elements);
    } catch (e: any) {
      if (e.name !== 'AbortError') {
         addLog('SYSTEM', `Failed to create file: ${e.message}`, 'error');
      }
    }
  };

  const saveToFile = async (handle: any, els: UIElement[]) => {
    if (!handle) return;
    try {
      const content = JSON.stringify({ elements: els, theme: appTheme }, null, 2);
      // Prevent loop if content hasn't changed logically
      if (content === lastSavedContent.current) return;

      const writable = await handle.createWritable();
      await writable.write(content);
      await writable.close();
      lastSavedContent.current = content;
      // Don't log every auto-save to avoid spam
      // addLog('SYSTEM', 'Saved to local file', 'info'); 
    } catch (e: any) {
      console.error("Save failed", e);
      addLog('SYSTEM', `Auto-save failed: ${e.message}`, 'error');
      setAutoSave(false); // Disable to prevent error loops
    }
  };

  const loadFromFile = async (handle: any) => {
    if (!handle) return;
    try {
      const file = await handle.getFile();
      const text = await file.text();
      
      // Prevent loop: if we just saved this content, don't reload it
      if (text === lastSavedContent.current) return;

      const data = JSON.parse(text);
      if (Array.isArray(data.elements)) {
         setElements(data.elements);
         if (data.theme) setAppTheme(data.theme);
         lastSavedContent.current = text;
         addLog('SYSTEM', 'Synced state from disk.', 'success');
      }
    } catch (e: any) {
      console.error("Load failed", e);
    }
  };

  // Used by MCPPanel to set the file handle if it finds a vibeui_state.json
  const onAutoLoadState = async (fileHandle: any) => {
      setFileHandle(fileHandle);
      await loadFromFile(fileHandle);
  };

  // Auto-Save Effect
  useEffect(() => {
    if (autoSave && fileHandle) {
        const timer = setTimeout(() => {
            saveToFile(fileHandle, elements);
        }, 500); // Debounce save
        return () => clearTimeout(timer);
    }
  }, [elements, appTheme, autoSave, fileHandle]);

  // Auto-Watch Effect (Polling)
  useEffect(() => {
    let interval: number;
    if (autoWatch && fileHandle) {
        interval = window.setInterval(() => {
            loadFromFile(fileHandle);
        }, 1000); // Check every second
    }
    return () => clearInterval(interval);
  }, [autoWatch, fileHandle]);


  // --- AI Logic ---

  const getVirtualDraftFile = async (currentEls: UIElement[]) => {
    return `
# VIRTUAL FILE: current_draft.py
# AI Instruction: The canvas background is '${appTheme.background}'. Ensure elements contrast well.
# Use the user's selected primary color '${appTheme.primaryColor}' for active elements.
# Images: 'content' field contains the filename, 'props.src' contains Base64 (ignore base64 for logic).
elements = ${JSON.stringify(currentEls.map(e => ({
  id: e.id, type: e.type, x: e.x, y: e.y, content: e.content, style: e.style
})), null, 2)}
    `;
  };

  const handleAIRequest = async (inputPrompt: string = prompt) => {
    if (!inputPrompt.trim()) return;
    setIsGenerating(true);
    addLog('USER', inputPrompt, 'info');
    
    try {
      const virtualDraft = await getVirtualDraftFile(elements);
      const allContext = [
        ...mcpFiles.map(f => `Filename: ${f.filename}\nContent:\n${f.content}`),
        `Filename: current_draft.py (LIVE)\nContent:\n${virtualDraft}`
      ].join('\n\n=================\n\n');

      const themedPrompt = `${inputPrompt} (Theme Preference: Primary Color is ${appTheme.primaryColor}, Background is ${appTheme.background})`;

      const { elements: newElements, thoughts } = await generateLayout(themedPrompt, elements, allContext, llmConfig);
      
      setElements(newElements);
      addLog('LLM', thoughts, 'success');
    } catch (err: any) {
      addLog('SYSTEM', `Error: ${err.message}`, 'error');
      if (err.message.includes("API Key") || err.message.includes("Failed to fetch")) setShowSettings(true);
    } finally {
      setIsGenerating(false);
      setPrompt(''); 
    }
  };

  const handleCommand = async (cmd: string) => {
    const parts = cmd.trim().split(' ');
    const command = parts[0].toLowerCase();
    const args = parts.slice(1).join(' ');

    if (command === 'ai') {
        await handleAIRequest(args);
    } else if (command === 'clear') {
        setLogs([]);
        setElements([]);
    } else if (command === 'export') {
        const lib = args || 'tkinter';
        await handleExport(lib);
    } else if (command === 'sync') {
        connectLocalFile();
    } else {
        addLog('SYSTEM', `Command '${command}' executed.`, 'info');
    }
  };

  const handleExport = async (lib: string) => {
     addLog('SYSTEM', `Generating ${lib.toUpperCase()} preview...`, 'info');
     try {
          // If exporting to web, we might not need python context as strictly, 
          // but if the user has backend code, it might help the LLM infer function names.
          // We'll pass the context regardless.
          const contextStr = mcpFiles.map(f => `File: ${f.filename}\nContent:\n${f.content}`).join('\n---\n');
          
          let code = "";
          if (['react', 'vue', 'html'].includes(lib)) {
             code = await generateWebExport(elements, lib as 'react'|'vue'|'html', llmConfig);
          } else {
             code = await generateCodeExport(elements, lib, contextStr, llmConfig);
          }
          
          // Open Preview Modal instead of just console log
          setPreviewLang(lib);
          setPreviewCode(code);
          setShowCodePreview(true);
          
          addLog('LLM', `Code generated.`, 'success');
     } catch (e: any) {
          addLog('SYSTEM', `Generation failed: ${e.message}`, 'error');
     }
  };

  const updateElement = useCallback((id: string, updates: Partial<UIElement>) => {
    setElements(prev => prev.map(el => el.id === id ? { ...el, ...updates } : el));
  }, []);

  const deleteElement = useCallback((id: string) => {
    setElements(prev => prev.filter(el => el.id !== id));
    setSelectedId(null);
  }, []);

  const addManualElement = (type: ElementType, x: number, y: number) => {
    const color = appTheme.primaryColor;
    const isDarkBg = appTheme.background.startsWith('#0') || appTheme.background.startsWith('#1') || appTheme.background.includes('black');
    
    // Default Style (Solid)
    let style = "";
    if (type === ElementType.BUTTON) {
        style = `bg-${color}-600 text-white hover:bg-${color}-700 shadow-sm rounded flex items-center justify-center transition-colors`;
    } else if (type === ElementType.INPUT) {
        style = isDarkBg ? `bg-gray-800 border border-gray-600 text-gray-200 rounded px-2` : `bg-white border border-gray-300 text-gray-800 rounded px-2 shadow-sm`;
    } else if (type === ElementType.CONTAINER) {
        style = isDarkBg ? `bg-gray-800/50 border-2 border-dashed border-gray-700 rounded` : `bg-gray-50 border-2 border-dashed border-gray-300 rounded`;
    } else if (type === ElementType.LABEL) {
        style = isDarkBg ? `text-gray-200 font-medium flex items-center` : `text-gray-800 font-medium flex items-center`;
    } else {
        style = isDarkBg ? `bg-gray-800 border border-gray-600 text-gray-200 rounded p-2` : `bg-white border border-gray-300 text-gray-800 rounded p-2 shadow-sm`;
    }

    const newEl: UIElement = {
      id: `el_${Math.random().toString(36).substr(2, 6)}`,
      type,
      x,
      y,
      width: type === ElementType.CONTAINER ? 300 : type === ElementType.IMAGE ? 100 : 120,
      height: type === ElementType.CONTAINER ? 200 : type === ElementType.IMAGE ? 100 : 40,
      content: type === ElementType.BUTTON ? "Button" : type === ElementType.IMAGE ? "image.png" : type.toString(),
      style,
      props: {}
    };
    
    if (type === ElementType.CHECKBOX) newEl.height = 24;

    setElements(prev => [...prev, newEl]);
    setDragTool('SELECT'); 
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (dragTool !== 'SELECT') {
      const rect = e.currentTarget.getBoundingClientRect();
      addManualElement(dragTool, e.clientX - rect.left, e.clientY - rect.top);
    } else {
      setSelectedId(null);
    }
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-[#1e1e1e] text-gray-200 overflow-hidden font-sans selection:bg-blue-500/30">
      
      {/* 1. Top Bar */}
      <TopBar 
        onOpenSettings={() => setShowSettings(true)}
        onToggleTerminal={() => setIsTerminalOpen(!isTerminalOpen)}
        onExport={handleExport}
        onClear={() => setElements([])}
        config={llmConfig}
        // Sync Props
        isLinked={!!fileHandle}
        fileName={fileHandle?.name}
        onLinkFile={connectLocalFile}
        onCreateFile={createLocalFile}
        autoSave={autoSave}
        toggleAutoSave={() => setAutoSave(!autoSave)}
        autoWatch={autoWatch}
        toggleAutoWatch={() => setAutoWatch(!autoWatch)}
      />

      <div className="flex flex-1 overflow-hidden">
        {/* 2. Left Toolbar (Toolbox) */}
        <div className="w-14 flex flex-col items-center py-4 bg-[#252526] border-r border-[#333] z-20 gap-3">
          <ToolButton icon={<MousePointer2 size={18} />} active={dragTool === 'SELECT'} onClick={() => setDragTool('SELECT')} label="Select" />
          <div className="w-8 h-px bg-[#333] my-1"></div>
          <ToolButton icon={<Square size={18} />} active={dragTool === ElementType.BUTTON} onClick={() => setDragTool(ElementType.BUTTON)} label="Button" />
          <ToolButton icon={<Type size={18} />} active={dragTool === ElementType.INPUT} onClick={() => setDragTool(ElementType.INPUT)} label="Input" />
          <ToolButton icon={<LayoutIcon size={18} />} active={dragTool === ElementType.CONTAINER} onClick={() => setDragTool(ElementType.CONTAINER)} label="Frame" />
          <ToolButton icon={<FileText size={18} />} active={dragTool === ElementType.TEXTAREA} onClick={() => setDragTool(ElementType.TEXTAREA)} label="Text" />
          <div className="w-8 h-px bg-[#333] my-1"></div>
          <ToolButton icon={<CheckSquare size={18} />} active={dragTool === ElementType.CHECKBOX} onClick={() => setDragTool(ElementType.CHECKBOX)} label="Check" />
          <ToolButton icon={<ToggleLeft size={18} />} active={dragTool === ElementType.SWITCH} onClick={() => setDragTool(ElementType.SWITCH)} label="Switch" />
          <ToolButton icon={<Sliders size={18} />} active={dragTool === ElementType.SLIDER} onClick={() => setDragTool(ElementType.SLIDER)} label="Slider" />
          <div className="w-8 h-px bg-[#333] my-1"></div>
          <ToolButton icon={<ImageIcon size={18} />} active={dragTool === ElementType.IMAGE} onClick={() => setDragTool(ElementType.IMAGE)} label="Image" />
        </div>

        {/* 3. Center Layout: Vertical Stack (Canvas -> Prompt -> Terminal) */}
        <div className="flex-1 flex flex-col min-w-0 bg-[#1e1e1e]">
          
          {/* Canvas (Takes remaining space) */}
          <div 
            className="flex-1 relative overflow-hidden shadow-inner"
            onMouseDown={(e) => { if (e.target === e.currentTarget) handleCanvasClick(e); }}
            style={{ 
              backgroundColor: appTheme.background,
              backgroundImage: appTheme.gridVisible 
                  ? (appTheme.background === '#ffffff' || appTheme.background === 'white' 
                      ? 'radial-gradient(#e5e7eb 1px, transparent 1px)' 
                      : 'radial-gradient(rgba(255,255,255,0.1) 1px, transparent 1px)')
                  : 'none', 
              backgroundSize: '20px 20px' 
            }}
          >
            {elements.map(el => (
              <ElementNode 
                key={el.id} 
                element={el} 
                isSelected={selectedId === el.id}
                onSelect={setSelectedId}
                onUpdate={updateElement}
                onDelete={deleteElement}
                scale={1}
              />
            ))}
          </div>

          {/* Prompt Area (Fixed at bottom of canvas area) */}
          <div className="h-auto bg-[#252526] border-t border-[#333] p-4 z-30 shrink-0">
              <div className="max-w-4xl mx-auto flex flex-col gap-2">
                  <div className="flex items-center gap-3 w-full bg-[#1e1e1e] border border-[#3c3c3c] rounded-lg px-3 py-2 shadow-sm focus-within:ring-1 focus-within:ring-blue-500 focus-within:border-blue-500 transition-all">
                      <Bot size={20} className={`text-${appTheme.primaryColor}-500 shrink-0`} />
                      <input 
                          type="text"
                          value={prompt}
                          onChange={(e) => setPrompt(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleAIRequest()}
                          placeholder="Instruct AI to modify the canvas..."
                          className="flex-1 bg-transparent border-none outline-none text-sm text-gray-200 placeholder-gray-500 h-6"
                      />
                      <button 
                          onClick={() => handleAIRequest()}
                          disabled={isGenerating}
                          className={`p-1.5 rounded-md hover:bg-gray-700 text-gray-400 hover:text-white disabled:opacity-50 transition-colors`}
                      >
                          {isGenerating ? <div className="animate-spin text-blue-500">⏳</div> : <Send size={16} />}
                      </button>
                  </div>
                  
                  <div className="flex justify-between items-center px-1">
                      <div className="text-[10px] text-gray-500 flex gap-4">
                          <span>{elements.length} Elements</span>
                          <span className="hover:text-gray-300 cursor-pointer" onClick={() => setIsTerminalOpen(p => !p)}>
                             {isTerminalOpen ? 'Close Terminal' : 'Open Terminal (`)'}
                          </span>
                      </div>
                  </div>
              </div>
          </div>

          {/* Terminal Panel (Docked at bottom, conditional rendering in flow) */}
          <Terminal 
            logs={logs} 
            isOpen={isTerminalOpen} 
            onToggle={() => setIsTerminalOpen(false)}
            onCommand={handleCommand}
            mcpFileCount={mcpFiles.length}
          />
        </div>

        {/* 4. Right Property/Context Panel */}
        {showRightPanel && (
            <div className="w-80 bg-[#252526] border-l border-[#333] flex flex-col z-20 shrink-0">
                <PropertyPanel 
                  selectedElement={elements.find(e => e.id === selectedId) || null}
                  onUpdateElement={updateElement}
                  appTheme={appTheme}
                  setAppTheme={setAppTheme}
                  mcpFiles={mcpFiles}
                  setMcpFiles={setMcpFiles}
                  // New Props for Context
                  setProjectHandle={setProjectHandle}
                  onAutoLoadState={onAutoLoadState}
                />
            </div>
        )}
      </div>

      <SettingsModal isOpen={showSettings} onClose={() => setShowSettings(false)} config={llmConfig} setConfig={setLlmConfig} />
      <CodePreviewModal 
        isOpen={showCodePreview} 
        onClose={() => setShowCodePreview(false)} 
        code={previewCode} 
        language={previewLang} 
        projectHandle={projectHandle} // Pass handle for saving
      />
    </div>
  );
}

const ToolButton = ({ icon, active, onClick, label }: { icon: React.ReactNode, active: boolean, onClick: () => void, label: string }) => (
  <button 
    onClick={onClick}
    className={`p-2 rounded-sm transition-all group relative ${active ? 'text-white bg-[#37373d]' : 'text-gray-400 hover:bg-[#2a2d2e] hover:text-gray-200'}`}
  >
    {icon}
    <span className="absolute left-10 top-1/2 -translate-y-1/2 bg-[#252526] text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 whitespace-nowrap z-50 pointer-events-none border border-[#333] shadow-xl">
      {label}
    </span>
  </button>
);
