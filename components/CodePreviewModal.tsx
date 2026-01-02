
import React from 'react';
import { X, Copy, Check, Save, FileCode } from 'lucide-react';

interface CodePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  code: string;
  language: string;
  projectHandle?: any; // Directory handle for default save location
}

export const CodePreviewModal: React.FC<CodePreviewModalProps> = ({ isOpen, onClose, code, language, projectHandle }) => {
  const [copied, setCopied] = React.useState(false);

  if (!isOpen) return null;

  // --- File Extension Logic ---
  const getFileInfo = () => {
    let ext = 'txt';
    let label = 'Text File';
    
    if (language === 'react') { ext = 'tsx'; label = 'React Component'; }
    else if (language === 'vue') { ext = 'vue'; label = 'Vue Component'; }
    else if (language === 'html') { ext = 'html'; label = 'HTML File'; }
    else if (language.includes('py') || language === 'tkinter' || language === 'pyqt' || language === 'textual') { ext = 'py'; label = 'Python Script'; }
    
    return { ext, label };
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveToDisk = async () => {
    const { ext, label } = getFileInfo();
    const suggestedName = `vibeui_export.${ext}`;

    try {
        // @ts-ignore - File System Access API
        if (window.showSaveFilePicker) {
            // 1. Open Native Save Dialog
            // @ts-ignore
            const handle = await window.showSaveFilePicker({
                suggestedName: suggestedName,
                startIn: projectHandle || undefined, // Default to project folder
                types: [{
                    description: label,
                    accept: { 'text/plain': [`.${ext}`] },
                }],
            });

            // 2. Write content
            const writable = await handle.createWritable();
            await writable.write(code);
            await writable.close();
            
        } else {
            // Fallback for browsers without File System Access API (Legacy Download)
            const blob = new Blob([code], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = suggestedName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }
    } catch (err: any) {
        if (err.name !== 'AbortError') {
            console.error('Failed to save file:', err);
            alert('Failed to save file. See console for details.');
        }
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center animate-fade-in p-8">
      <div className="bg-[#1e1e1e] border border-gray-700 rounded-lg w-full max-w-5xl h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-700 bg-[#252526]">
          <div className="flex items-center gap-3">
             <div className="p-2 bg-blue-900/30 rounded border border-blue-800 text-blue-400">
                <FileCode size={18} />
             </div>
             <div>
                <h3 className="font-semibold text-gray-200 text-sm">Generated Code Preview</h3>
                <p className="text-[10px] text-gray-500">Target: {language.toUpperCase()}</p>
             </div>
          </div>
          <div className="flex items-center gap-3">
             <button 
                onClick={handleSaveToDisk}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded text-xs font-medium text-white transition-colors shadow-sm"
                title="Browse folder and save"
             >
                <Save size={14} />
                Save to Disk...
             </button>

             <div className="h-6 w-px bg-gray-700 mx-1"></div>

             <button 
                onClick={handleCopy}
                className={`flex items-center gap-2 px-4 py-2 rounded text-xs font-medium transition-colors border ${
                    copied ? 'bg-green-900/20 border-green-800 text-green-400' : 'bg-[#333] hover:bg-[#444] border-gray-600 text-gray-300'
                }`}
             >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? 'Copied' : 'Copy'}
             </button>
             
             <button onClick={onClose} className="text-gray-400 hover:text-white p-2 ml-1 rounded-full hover:bg-white/10 transition-colors">
                <X size={20} />
             </button>
          </div>
        </div>

        {/* Code Body */}
        <div className="flex-1 overflow-auto custom-scrollbar bg-[#1e1e1e] relative group">
             <pre className="p-6 text-xs font-mono leading-relaxed text-blue-100 tab-4">
                <code>{code}</code>
             </pre>
        </div>
        
        {/* Footer */}
        <div className="px-5 py-2 bg-[#252526] border-t border-gray-700 text-[10px] text-gray-500 flex justify-between items-center">
            <span>AI Generated Content &bull; Review before production use</span>
            <div className="flex gap-4">
                <span>Lines: {code.split('\n').length}</span>
                <span>Chars: {code.length.toLocaleString()}</span>
            </div>
        </div>
      </div>
    </div>
  );
};
