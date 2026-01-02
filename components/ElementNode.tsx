
import React, { useState, useEffect, useRef } from 'react';
import { UIElement, ElementType } from '../types';
import { GripVertical, Trash2, ChevronDown, Check, Image as ImageIcon, Zap } from 'lucide-react';

interface ElementNodeProps {
  element: UIElement;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onUpdate: (id: string, updates: Partial<UIElement>) => void;
  onDelete: (id: string) => void;
  scale: number;
}

export const ElementNode: React.FC<ElementNodeProps> = ({ 
  element, isSelected, onSelect, onUpdate, onDelete, scale 
}) => {
  const nodeRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isResizing, setIsResizing] = useState(false);
  const [resizeStart, setResizeStart] = useState({ x: 0, y: 0, w: 0, h: 0 });

  // Content Editing (Label/Placeholder)
  const [isEditingContent, setIsEditingContent] = useState(false);
  const [editValue, setEditValue] = useState(element.content);

  // ID Editing
  const [isEditingId, setIsEditingId] = useState(false);
  const [tempId, setTempId] = useState(element.id);

  // Has Events?
  const hasEvents = element.events && Object.keys(element.events).some(k => !!element.events![k as keyof typeof element.events]);

  // --- Rendering Logic ---
  const renderContent = () => {
    // Crucial: pointer-events-none prevents children from stealing drag/resize events when not strictly editing text
    const pointerEvents = isEditingContent ? 'pointer-events-auto' : 'pointer-events-none';
    const commonClasses = `w-full h-full ${element.style} ${pointerEvents} overflow-hidden select-none`;

    if (isEditingContent && element.type !== ElementType.IMAGE) {
      return (
        <input 
          autoFocus
          className="w-full h-full bg-blue-900/50 text-white px-1 outline-none border border-blue-400 rounded text-sm"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={finishEditingContent}
          onKeyDown={(e) => e.key === 'Enter' && finishEditingContent()}
        />
      );
    }
    
    switch (element.type) {
      case ElementType.BUTTON:
        return <button className={`flex items-center justify-center ${commonClasses}`}>{element.content}</button>;
      case ElementType.INPUT:
        return <input type="text" placeholder={element.content} className={`px-2 ${commonClasses} bg-gray-800 border border-gray-600 rounded`} readOnly />;
      case ElementType.TEXTAREA:
        return <textarea placeholder={element.content} className={`p-2 ${commonClasses} bg-gray-800 border border-gray-600 rounded resize-none`} readOnly />;
      case ElementType.LABEL:
        return <div className={`flex items-center ${commonClasses}`}>{element.content}</div>;
      case ElementType.CONTAINER:
        return <div className={`border-2 border-dashed border-gray-600 rounded ${commonClasses} bg-opacity-10 bg-white`}></div>;
      case ElementType.IMAGE:
        return (
            <div className={`flex items-center justify-center bg-gray-800 border border-gray-600 rounded ${commonClasses} relative overflow-hidden`}>
                {element.props?.src ? (
                    <img src={element.props.src} alt={element.content} className="w-full h-full object-cover pointer-events-none" />
                ) : (
                    <div className="flex flex-col items-center text-gray-500 gap-1">
                        <ImageIcon size={24} />
                        <span className="text-[10px]">{element.content}</span>
                    </div>
                )}
            </div>
        );
      case ElementType.CHECKBOX:
        // Use flex layout from style if available (supports flex-row-reverse for Label Left)
        return <div className={`${commonClasses} ${!element.style.includes('flex') ? 'flex items-center gap-2' : ''}`}>
          <div className="w-4 h-4 border border-gray-400 bg-gray-800 rounded-sm shrink-0"></div>
          <span className="truncate">{element.content}</span>
        </div>;
      case ElementType.SWITCH:
        // Use flex layout from style if available
        return <div className={`${commonClasses} ${!element.style.includes('flex') ? 'flex items-center gap-2' : ''}`}>
            <div className="w-10 h-5 bg-gray-600 rounded-full relative shrink-0">
                <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-white rounded-full"></div>
            </div>
            <span className="truncate">{element.content}</span>
        </div>;
      case ElementType.SLIDER:
        return <div className={`flex items-center justify-center ${commonClasses}`}>
             <div className="w-full h-1 bg-gray-600 rounded relative">
                 <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1/3 h-1 bg-blue-500 rounded"></div>
                 <div className="absolute left-1/3 top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full shadow"></div>
             </div>
        </div>;
      case ElementType.PROGRESS:
        return <div className={`flex items-center justify-center ${commonClasses}`}>
             <div className="w-full h-2 bg-gray-700 rounded overflow-hidden">
                 <div className="h-full w-2/3 bg-blue-500"></div>
             </div>
        </div>;
      case ElementType.DROPDOWN:
         return <div className={`flex items-center justify-between px-2 bg-gray-800 border border-gray-600 rounded ${commonClasses}`}>
             <span>{element.content}</span>
             <ChevronDown size={14} />
         </div>;
      default:
        return <div className={commonClasses}>{element.content}</div>;
    }
  };

  // --- Handlers ---
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0 || isEditingContent) return; 
    e.stopPropagation(); // Stop bubbling to canvas
    onSelect(element.id);
    setIsDragging(true);
    setDragOffset({ x: e.clientX - element.x, y: e.clientY - element.y });
  };

  const handleResizeStart = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setIsResizing(true);
    setResizeStart({ x: e.clientX, y: e.clientY, w: element.width, h: element.height });
  };

  const finishEditingContent = () => {
    setIsEditingContent(false);
    onUpdate(element.id, { content: editValue });
  };
  
  const saveId = () => {
    setIsEditingId(false);
    if (tempId !== element.id && tempId.trim() !== '') {
        onUpdate(element.id, { id: tempId });
    } else {
        setTempId(element.id);
    }
  };

  const handleDoubleClick = () => {
    if (element.type === ElementType.IMAGE) {
        fileInputRef.current?.click();
    } else {
        setIsEditingContent(true);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (ev) => {
            const result = ev.target?.result as string;
            // Store the Base64 data in props.src for display
            // Store the filename in content for code generation reference
            onUpdate(element.id, { 
                props: { ...element.props, src: result },
                content: file.name
            });
        };
        reader.readAsDataURL(file);
    }
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        onUpdate(element.id, { x: e.clientX - dragOffset.x, y: e.clientY - dragOffset.y });
      } else if (isResizing) {
        const deltaX = e.clientX - resizeStart.x;
        const deltaY = e.clientY - resizeStart.y;
        onUpdate(element.id, { 
          width: Math.max(20, resizeStart.w + deltaX), 
          height: Math.max(20, resizeStart.h + deltaY) 
        });
      }
    };
    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
    };

    if (isDragging || isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, isResizing, dragOffset, resizeStart, element.id, onUpdate]);

  return (
    <div
      ref={nodeRef}
      style={{
        position: 'absolute',
        left: element.x,
        top: element.y,
        width: element.width,
        height: element.height,
        zIndex: isSelected ? 10 : 1,
      }}
      className={`group absolute ${isSelected ? 'ring-2 ring-blue-500' : 'hover:ring-1 hover:ring-gray-500'}`}
      onMouseDown={handleMouseDown}
      onDoubleClick={handleDoubleClick}
    >
      {/* Event Indicator (Small Lightning Bolt) */}
      {hasEvents && !isSelected && (
          <div className="absolute -top-2 -right-2 bg-yellow-600 text-white rounded-full p-0.5 z-20 shadow-sm border border-black">
              <Zap size={8} fill="currentColor" />
          </div>
      )}

      {/* Selection UI (Floating Header) */}
      {isSelected && (
        <div className="absolute -top-8 left-0 flex items-center gap-1 z-30 animate-fade-in">
           {/* ID Editor */}
           <div className="bg-blue-600 text-white text-xs rounded flex items-center overflow-hidden shadow-lg">
             <div className="px-1.5 py-1 bg-blue-700 cursor-grab">
                <GripVertical size={12} />
             </div>
             {isEditingId ? (
                <div className="flex items-center bg-white">
                    <input 
                        className="w-20 px-1 py-0.5 text-black outline-none border-none text-xs font-mono"
                        value={tempId}
                        onChange={(e) => setTempId(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && saveId()}
                        autoFocus
                    />
                    <button onClick={saveId} className="px-1 text-green-600 hover:bg-gray-100"><Check size={12} /></button>
                </div>
             ) : (
                <span 
                    className="px-2 py-1 font-mono hover:bg-blue-500 cursor-text" 
                    onDoubleClick={(e) => { e.stopPropagation(); setIsEditingId(true); }}
                    title="Double click to rename ID"
                >
                    {element.id}
                </span>
             )}
           </div>

           {/* Event Indicator (Selected State) */}
           {hasEvents && (
              <div className="bg-yellow-600 text-white p-1 rounded shadow-lg flex items-center justify-center" title="Has Events Configured">
                  <Zap size={12} fill="currentColor" />
              </div>
           )}

           <button 
             onClick={(e) => { e.stopPropagation(); onDelete(element.id); }}
             className="bg-red-600 text-white p-1 rounded hover:bg-red-500 shadow-lg"
           >
             <Trash2 size={12} />
           </button>
        </div>
      )}
      
      {/* Hidden File Input for Image Upload */}
      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        accept="image/*" 
        onChange={handleFileChange} 
      />

      {/* Content */}
      <div className="w-full h-full">
        {renderContent()}
      </div>

      {/* Resize Handle (Large Hit Area) */}
      {isSelected && (
          <div 
            className="absolute -bottom-1.5 -right-1.5 w-5 h-5 bg-white border-2 border-blue-500 rounded-full cursor-se-resize z-20 shadow-sm"
            onMouseDown={handleResizeStart}
          />
      )}
    </div>
  );
};
