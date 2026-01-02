
import React, { useState, useRef, useEffect } from 'react';
import { 
  Settings, 
  Download, 
  TerminalSquare, 
  Monitor,
  RefreshCw,
  Save,
  Eye,
  FilePlus,
  FolderOpen,
  Code,
  Zap,
  ChevronDown,
  Layout
} from 'lucide-react';
import { LLMConfig } from '../types';

interface TopBarProps {
  onOpenSettings: () => void;
  onToggleTerminal: () => void;
  onExport: (lib: string) => void;
  onClear: () => void;
  config: LLMConfig;
  // Sync Props
  isLinked: boolean;
  fileName?: string;
  onLinkFile: () => void;
  onCreateFile: () => void;
  autoSave: boolean;
  toggleAutoSave: () => void;
  autoWatch: boolean;
  toggleAutoWatch: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ 
  onOpenSettings, 
  onToggleTerminal, 
  onExport, 
  onClear,
  config,
  isLinked,
  fileName,
  onLinkFile,
  onCreateFile,
  autoSave,
  toggleAutoSave,
  autoWatch,
  toggleAutoWatch
}) => {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setActiveMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const MenuDropdown = ({ title, children, highlight }: { title: string, children: React.ReactNode, highlight?: boolean }) => (
    <div className="relative">
      <button 
        className={`px-3 py-1 text-xs hover:bg-[#3c3c3c] rounded-sm transition-colors flex items-center gap-1 ${
             activeMenu === title ? 'bg-[#3c3c3c] text-white' : highlight ? 'text-blue-400' : 'text-gray-300'
        }`}
        onClick={() => setActiveMenu(activeMenu === title ? null : title)}
      >
        {title} {highlight && <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse"></span>}
      </button>
      {activeMenu === title && (
        <div className="absolute top-full left-0 mt-1 w-64 bg-[#252526] border border-[#454545] shadow-xl rounded-md py-1 z-50 flex flex-col animate-fade-in">
          {children}
        </div>
      )}
    </div>
  );

  const MenuItem = ({ icon, label, onClick, shortcut, checked }: { icon?: React.ReactNode, label: string, onClick: () => void, shortcut?: string, checked?: boolean }) => (
    <button 
      className="flex items-center justify-between px-3 py-1.5 text-xs text-gray-300 hover:bg-[#04395e] hover:text-white w-full text-left group"
      onClick={() => { onClick(); if(shortcut !== 'toggle') setActiveMenu(null); }}
    >
      <div className="flex items-center gap-2">
        {icon && <span className="text-gray-400 group-hover:text-white">{icon}</span>}
        <span>{label}</span>
      </div>
      {checked !== undefined && (
          <div className={`w-8 h-4 rounded-full relative transition-colors ${checked ? 'bg-blue-600' : 'bg-gray-600'}`}>
              <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${checked ? 'left-4.5' : 'left-0.5'}`} style={{ left: checked ? '18px' : '2px' }}></div>
          </div>
      )}
      {shortcut && shortcut !== 'toggle' && <span className="text-[10px] text-gray-500 group-hover:text-gray-300 ml-4">{shortcut}</span>}
    </button>
  );

  return (
    <div className="h-10 bg-[#1e1e1e] border-b border-[#333] flex items-center justify-between px-3 select-none" ref={menuRef}>
      
      {/* Left: Branding & Menus */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 mr-2">
           <div className="w-5 h-5 bg-gradient-to-br from-indigo-500 to-purple-600 rounded flex items-center justify-center text-white font-bold text-xs shadow-lg">
             V
           </div>
           <span className="text-sm font-semibold text-gray-200 tracking-tight">VibeUI Studio</span>
        </div>

        <div className="h-4 w-px bg-[#333] mx-1"></div>

        <div className="flex items-center gap-1">
          {/* --- FILE MENU --- */}
          <MenuDropdown title="File">
             <div className="px-3 py-1 text-[10px] text-gray-500 uppercase font-bold tracking-wider">Project State</div>
             <MenuItem icon={<FilePlus size={12}/>} label="New Project" onClick={onClear} />
             <MenuItem icon={<FolderOpen size={12}/>} label="Open Project..." onClick={onLinkFile} shortcut="Ctrl+O" />
             <MenuItem icon={<Save size={12}/>} label="Save Project As..." onClick={onCreateFile} shortcut="Ctrl+S" />
             
             <div className="h-px bg-[#333] my-1"></div>
             <MenuItem icon={<Settings size={12}/>} label="Preferences" onClick={onOpenSettings} />
          </MenuDropdown>

          {/* --- VIEW MENU --- */}
          <MenuDropdown title="View">
             <MenuItem icon={<TerminalSquare size={12}/>} label="Toggle Terminal" onClick={onToggleTerminal} shortcut="`" />
          </MenuDropdown>

          {/* --- SYNC MENU --- */}
          <MenuDropdown title="Sync" highlight={isLinked}>
             <div className="px-3 py-1.5 text-[10px] text-gray-500 uppercase font-bold tracking-wider">Live Connection</div>
             {!isLinked ? (
                 <div className="px-3 py-1 text-xs text-gray-500 italic">
                    No active file linked.
                 </div>
             ) : (
                 <div className="px-3 py-1 text-xs text-green-400 truncate max-w-[200px] border-b border-[#333] mb-1">
                    Linked: {fileName}
                 </div>
             )}
             
             <MenuItem 
                icon={<RefreshCw size={12}/>} 
                label="Auto-Save to Disk" 
                onClick={toggleAutoSave} 
                checked={autoSave}
                shortcut="toggle"
             />
             <MenuItem 
                icon={<Eye size={12}/>} 
                label="Watch Disk (Poll)" 
                onClick={toggleAutoWatch} 
                checked={autoWatch}
                shortcut="toggle"
             />
          </MenuDropdown>
        </div>
      </div>

      {/* Right: Actions & Status */}
      <div className="flex items-center gap-3">
         {/* Status Indicators */}
         {isLinked && (
             <div className="flex items-center gap-2 px-2 py-1 bg-blue-900/30 rounded border border-blue-900 text-[10px] text-blue-300 animate-fade-in">
                 <RefreshCw size={10} className={autoWatch || autoSave ? "animate-spin-slow" : ""} />
                 <span>Synced</span>
             </div>
         )}
        <div className="flex items-center gap-2 px-2 py-1 bg-[#252526] rounded border border-[#333] text-[10px] text-gray-400">
           {config.provider === 'gemini' ? <Monitor size={10} className="text-blue-400"/> : <Monitor size={10} className="text-green-400"/>}
           <span>{config.model}</span>
        </div>

        <div className="h-4 w-px bg-[#333] mx-1"></div>

        {/* --- BIG EXPORT BUTTON --- */}
        <div className="relative">
            <button 
                className={`flex items-center gap-2 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded transition-all shadow-sm active:scale-95 ${activeMenu === 'EXPORT_BTN' ? 'bg-indigo-500 ring-2 ring-indigo-400 ring-opacity-50' : ''}`}
                onClick={() => setActiveMenu(activeMenu === 'EXPORT_BTN' ? null : 'EXPORT_BTN')}
            >
                <Zap size={14} fill="currentColor" />
                <span>Export Build</span>
                <ChevronDown size={12} className={`transition-transform ${activeMenu === 'EXPORT_BTN' ? 'rotate-180' : ''}`}/>
            </button>

            {/* Export Dropdown */}
            {activeMenu === 'EXPORT_BTN' && (
                <div className="absolute top-full right-0 mt-2 w-56 bg-[#252526] border border-[#454545] shadow-2xl rounded-md py-1 z-50 flex flex-col animate-fade-in">
                    <div className="px-3 py-2 bg-[#2d2d2d] border-b border-[#333]">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Select Framework</span>
                    </div>
                    
                    <div className="p-1">
                        <MenuItem icon={<Code size={14} className="text-cyan-400"/>} label="React (Tailwind + TSX)" onClick={() => onExport('react')} />
                        <MenuItem icon={<Code size={14} className="text-emerald-400"/>} label="Vue 3 (Composition)" onClick={() => onExport('vue')} />
                        <MenuItem icon={<Code size={14} className="text-orange-400"/>} label="HTML (Tailwind CDN)" onClick={() => onExport('html')} />
                    </div>
                    
                    <div className="h-px bg-[#333] mx-2 my-1"></div>
                    
                    <div className="p-1">
                        <MenuItem icon={<Layout size={14} className="text-blue-300"/>} label="Python Tkinter" onClick={() => onExport('tkinter')} />
                        <MenuItem icon={<Layout size={14} className="text-green-300"/>} label="Python PyQt6" onClick={() => onExport('pyqt')} />
                        <MenuItem icon={<TerminalSquare size={14} className="text-gray-300"/>} label="Python Textual (TUI)" onClick={() => onExport('textual')} />
                    </div>
                </div>
            )}
        </div>

      </div>
    </div>
  );
};
