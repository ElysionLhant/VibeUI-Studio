
import React, { useRef, useState } from 'react';
import { MCPContext } from '../types';
import { Database, FileCode, Upload, Trash, FileText, AlertCircle, Zap, ShieldCheck, FolderOpen } from 'lucide-react';

interface MCPPanelProps {
  files: MCPContext[];
  setFiles: React.Dispatch<React.SetStateAction<MCPContext[]>>;
  setProjectHandle?: (handle: any) => void;
  onAutoLoadState?: (handle: any) => void;
}

export const MCPPanel: React.FC<MCPPanelProps> = ({ files, setFiles, setProjectHandle, onAutoLoadState }) => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const totalChars = files.reduce((acc, f) => acc + f.content.length, 0);

  // --- Python Optimization Logic ---
  const optimizePythonCode = (code: string): string => {
    const lines = code.split('\n');
    let outputLines: string[] = [];
    let insideDocstring = false;

    // Add a header to tell LLM this is a summary
    outputLines.push("# NOTE: Implementation details removed for efficiency. Only signatures retained.");

    for (const line of lines) {
        const trimmed = line.trim();
        
        // Simple docstring skipping
        if (trimmed.startsWith('"""') || trimmed.startsWith("'''")) {
            if (trimmed.length > 3 && (trimmed.endsWith('"""') || trimmed.endsWith("'''"))) {
                continue; // One-line docstring
            }
            insideDocstring = !insideDocstring;
            continue;
        }
        if (insideDocstring) continue;

        // Keep Imports
        if (trimmed.startsWith('import ') || trimmed.startsWith('from ')) {
            outputLines.push(line);
            continue;
        }

        // Keep Class definitions
        if (trimmed.startsWith('class ')) {
            outputLines.push(line);
            continue;
        }

        // Keep Function definitions (signatures)
        if (trimmed.startsWith('def ')) {
            outputLines.push(line);
            // Add a placeholder indicating body is hidden, maintaining rough indentation
            const indentation = line.match(/^\s*/)?.[0] || '';
            outputLines.push(`${indentation}    # ... implementation hidden ...`);
            continue;
        }

        // Keep Decorators
        if (trimmed.startsWith('@')) {
            outputLines.push(line);
            continue;
        }
        
        // Keep variables that look like constants (UPPERCASE) or simple assignments at top level
        // This is heuristic: avoid keeping internal logic lines
        if (trimmed.match(/^[A-Z_][A-Z0-9_]*\s*=/)) {
            outputLines.push(line);
        }
    }
    
    return outputLines.join('\n');
  };

  // --- Folder Recursion Logic ---
  const handleFolderSelection = async () => {
    try {
        // @ts-ignore - File System Access API
        const dirHandle = await window.showDirectoryPicker();
        if (!dirHandle) return;

        if (setProjectHandle) setProjectHandle(dirHandle);

        const newFiles: MCPContext[] = [];
        
        // Recursive function to read files
        const readDir = async (handle: any, path: string) => {
            for await (const entry of handle.values()) {
                const fullPath = path ? `${path}/${entry.name}` : entry.name;
                
                if (entry.kind === 'file') {
                    // Check for Project State JSON
                    if (entry.name === 'vibeui_state.json' && onAutoLoadState) {
                        onAutoLoadState(entry);
                    }

                    // Filter relevant code files
                    if (entry.name.match(/\.(py|js|jsx|ts|tsx|html|css|json|md)$/i) && 
                        !entry.name.startsWith('.') && 
                        entry.name !== 'vibeui_state.json' // Don't add state file to LLM context
                    ) {
                        try {
                            const file = await entry.getFile();
                            if (file.size < 2000000) { // < 2MB
                                let text = await file.text();
                                
                                // Auto-Optimize Python
                                if (entry.name.endsWith('.py') && text.length > 500) {
                                    text = optimizePythonCode(text);
                                }
                                
                                newFiles.push({
                                    filename: fullPath,
                                    content: text
                                });
                            }
                        } catch (err) {
                            console.warn("Failed to read file", fullPath, err);
                        }
                    }
                } else if (entry.kind === 'directory') {
                    if (entry.name !== '__pycache__' && entry.name !== 'node_modules' && !entry.name.startsWith('.')) {
                        await readDir(entry, fullPath);
                    }
                }
            }
        };

        await readDir(dirHandle, '');
        setFiles(prev => [...prev, ...newFiles]);

    } catch (err: any) {
        if (err.name !== 'AbortError') {
            console.error("Directory picker failed", err);
            alert("Could not access directory. Try using Chrome or Edge.");
        }
    }
  };

  const processFiles = async (fileList: FileList | null) => {
    if (!fileList) return;
    
    const newFiles: MCPContext[] = [];
    
    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      
      // Basic exclusions
      if (file.name.startsWith('.') || file.name === '__pycache__' || file.name === 'node_modules') continue;
      if (file.size > 2000000) { 
        continue; 
      }
      
      try {
        let text = await readFileAsText(file);
        
        let isOptimized = false;
        if (file.name.endsWith('.py') && text.length > 500) {
            text = optimizePythonCode(text);
            isOptimized = true;
        }

        const displayName = file.webkitRelativePath || file.name;

        newFiles.push({
          filename: displayName,
          content: text
        });
      } catch (e) {
        console.error("Failed to read file", file.name, e);
      }
    }
    
    setFiles(prev => [...prev, ...newFiles]);
  };

  const readFileAsText = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target?.result as string);
      reader.onerror = (e) => reject(e);
      reader.readAsText(file);
    });
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    processFiles(e.dataTransfer.files);
  };

  const removeFile = (idx: number) => {
    setFiles(prev => prev.filter((_, i) => i !== idx));
  };

  return (
    <div className="h-full flex flex-col bg-gray-900 w-full text-gray-300">
      <div className="p-4 border-b border-gray-700 bg-gray-850">
        <div className="flex items-center gap-2 font-semibold text-white">
          <Database size={16} className="text-green-500" />
          <span>Project Context</span>
        </div>
        <p className="text-xs text-gray-500 mt-1 whitespace-normal break-words leading-relaxed">
          Load your project files or entire folders to let AI understand your codebase.
        </p>
        <div className="mt-2 flex items-center gap-2 text-[10px] text-gray-400">
           <AlertCircle size={10} /> 
           <span>Context Usage: {totalChars.toLocaleString()} chars</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {/* Drop Zone */}
        <div 
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            className={`border-2 border-dashed rounded-lg p-6 flex flex-col items-center justify-center text-center transition-colors ${
                isDragging ? 'border-blue-500 bg-blue-900/20' : 'border-gray-700 hover:border-gray-500 hover:bg-gray-800'
            }`}
        >
             <Upload size={24} className="mb-2 text-gray-400" />
             <span className="text-sm font-medium text-gray-300">Drag files here</span>
             
             <div className="flex gap-2 mt-3">
                 <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1 bg-[#333] hover:bg-[#444] rounded text-xs border border-gray-600 flex items-center gap-1"
                 >
                    <FileText size={10} /> Files
                 </button>
                 <button 
                    onClick={handleFolderSelection}
                    className="px-3 py-1 bg-[#333] hover:bg-[#444] rounded text-xs border border-gray-600 flex items-center gap-1"
                 >
                    <FolderOpen size={10} /> Folder
                 </button>
             </div>

            <input 
                type="file" 
                multiple 
                ref={fileInputRef} 
                className="hidden" 
                accept=".py,.js,.jsx,.ts,.tsx,.json,.md,.css,.html"
                onChange={(e) => processFiles(e.target.files)}
            />
        </div>

        {/* File List */}
        <div className="space-y-2">
            {files.map((file, idx) => {
                const isPy = file.filename.endsWith('.py');
                const isOptimized = isPy && file.content.includes("Implementation details removed");
                
                return (
                    <div key={idx} className="bg-gray-800 rounded border border-gray-700 p-2 text-sm group relative">
                        <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2 text-blue-300 font-mono text-xs overflow-hidden">
                                <FileCode size={12} className="shrink-0" />
                                <span className="truncate" title={file.filename}>{file.filename}</span>
                                {isOptimized && (
                                    <span className="flex items-center gap-0.5 text-[8px] bg-green-900/50 text-green-400 px-1 rounded border border-green-800" title="Signatures Only (Token Optimized)">
                                        <ShieldCheck size={8} /> OPTIMIZED
                                    </span>
                                )}
                            </div>
                            <span className="text-[10px] text-gray-600 font-mono mr-6">
                                {file.content.length} chars
                            </span>
                            <button 
                                onClick={(e) => { e.stopPropagation(); removeFile(idx); }}
                                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-red-400 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                                <Trash size={12} />
                            </button>
                        </div>
                    </div>
                );
            })}
        </div>
      </div>
    </div>
  );
};
