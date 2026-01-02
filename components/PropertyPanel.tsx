
import React, { useState } from 'react';
import { UIElement, AppTheme, MCPContext, ElementType } from '../types';
import { Palette, Layers, FileCode, Hash, Type, MousePointerClick, Check, Box, Zap, Activity, AlignLeft, AlignRight, StretchHorizontal, Baseline } from 'lucide-react';
import { MCPPanel } from './MCPPanel';

interface PropertyPanelProps {
  selectedElement: UIElement | null;
  onUpdateElement: (id: string, updates: Partial<UIElement>) => void;
  appTheme: AppTheme;
  setAppTheme: (theme: AppTheme) => void;
  mcpFiles: MCPContext[];
  setMcpFiles: React.Dispatch<React.SetStateAction<MCPContext[]>>;
  // Added Props for Project Management
  setProjectHandle: (handle: any) => void;
  onAutoLoadState: (handle: any) => void;
}

const TAILWIND_COLORS = [
  { name: 'Red', class: 'red' },
  { name: 'Orange', class: 'orange' },
  { name: 'Amber', class: 'amber' },
  { name: 'Green', class: 'green' },
  { name: 'Blue', class: 'blue' },
  { name: 'Indigo', class: 'indigo' },
  { name: 'Violet', class: 'violet' },
  { name: 'Pink', class: 'pink' },
  { name: 'Gray', class: 'gray' },
  { name: 'Zinc', class: 'zinc' },
];

const STYLE_VARIANTS: Record<string, { label: string, icon?: React.ReactNode, template: (color: string) => string }[]> = {
    [ElementType.BUTTON]: [
        { label: 'Solid', template: (c) => `bg-${c}-600 text-white hover:bg-${c}-700 shadow-sm rounded flex items-center justify-center` },
        { label: 'Outline', template: (c) => `border-2 border-${c}-600 text-${c}-600 hover:bg-${c}-50 rounded flex items-center justify-center` },
        { label: 'Ghost', template: (c) => `text-${c}-600 hover:bg-${c}-100 rounded flex items-center justify-center` },
        { label: 'Soft', template: (c) => `bg-${c}-100 text-${c}-700 hover:bg-${c}-200 rounded flex items-center justify-center` },
    ],
    [ElementType.INPUT]: [
        { label: 'Standard', template: (c) => `border border-gray-300 bg-white text-gray-900 rounded px-2 focus:ring-2 focus:ring-${c}-500 outline-none shadow-sm` },
        { label: 'Filled', template: (c) => `bg-gray-100 border-b-2 border-gray-300 text-gray-900 rounded-t px-2 focus:border-${c}-500 outline-none` },
        { label: 'Minimal', template: (c) => `border-b border-gray-300 bg-transparent text-gray-900 rounded-none px-0 focus:border-${c}-500 outline-none` },
    ],
    [ElementType.CONTAINER]: [
        { label: 'Card', template: (c) => `bg-white border border-gray-200 shadow-sm rounded-lg` },
        { label: 'Dashed', template: (c) => `border-2 border-dashed border-gray-300 bg-gray-50 rounded` },
        { label: 'Solid', template: (c) => `bg-${c}-50 border border-${c}-200 rounded` },
        { label: 'Transparent', template: (c) => `bg-transparent border border-gray-200 rounded` },
    ],
    [ElementType.SWITCH]: [
        { label: 'Label Right (Default)', icon: <AlignLeft size={12}/>, template: (c) => `flex flex-row items-center gap-3` },
        { label: 'Label Left', icon: <AlignRight size={12}/>, template: (c) => `flex flex-row-reverse items-center gap-3` },
        { label: 'Spread / Setting Row', icon: <StretchHorizontal size={12}/>, template: (c) => `flex flex-row-reverse items-center justify-between w-full px-1` },
    ],
    [ElementType.CHECKBOX]: [
        { label: 'Label Right', template: (c) => `flex flex-row items-center gap-2` },
        { label: 'Label Left', template: (c) => `flex flex-row-reverse items-center gap-2` },
    ]
};

export const PropertyPanel: React.FC<PropertyPanelProps> = ({ 
  selectedElement, 
  onUpdateElement, 
  appTheme, 
  setAppTheme,
  mcpFiles,
  setMcpFiles,
  setProjectHandle,
  onAutoLoadState
}) => {
  const [activeTab, setActiveTab] = useState<'PROPS' | 'CONTEXT'>('PROPS');
  const [customBg, setCustomBg] = useState(appTheme.background);

  const applyCustomBg = () => {
    setAppTheme({ ...appTheme, background: customBg });
  };

  const updateElementColor = (colorName: string) => {
    if (!selectedElement) return;
    let newStyle = selectedElement.style;
    ['red','orange','amber','green','blue','indigo','violet','pink','gray','zinc'].forEach(c => {
        newStyle = newStyle.split(c).join(colorName);
    });
    onUpdateElement(selectedElement.id, { style: newStyle });
  };

  const updateTextColor = (twClass: string) => {
    if (!selectedElement) return;
    let newStyle = selectedElement.style;
    // Regex matches: text-white, text-black, text-transparent, text-current, text-{color}-{shade}
    const regex = /\btext-(white|black|transparent|current|([a-z]+)-(\d{2,3}))\b/g;
    newStyle = newStyle.replace(regex, '').trim();
    // Append new color
    onUpdateElement(selectedElement.id, { style: `${newStyle} ${twClass}`.trim() });
  };

  const applyVariant = (variantLabel: string) => {
    if (!selectedElement) return;
    const variants = STYLE_VARIANTS[selectedElement.type];
    const variant = variants?.find(v => v.label === variantLabel);
    if (variant) {
        onUpdateElement(selectedElement.id, { style: variant.template(appTheme.primaryColor) });
    }
  };

  const updateEvent = (eventType: 'onClick' | 'onChange' | 'onSubmit', value: string) => {
    if (!selectedElement) return;
    onUpdateElement(selectedElement.id, {
        events: {
            ...selectedElement.events,
            [eventType]: value
        }
    });
  };

  const TEXT_COLORS = [
    { label: 'Default', class: '', bg: 'bg-transparent border border-gray-600' }, // Removes class, uses inherited
    { label: 'White', class: 'text-white', bg: 'bg-white' },
    { label: 'Gray', class: 'text-gray-400', bg: 'bg-gray-400' },
    { label: 'Dark', class: 'text-gray-900', bg: 'bg-gray-900' },
    { label: 'Black', class: 'text-black', bg: 'bg-black' },
    { label: 'Primary', class: `text-${appTheme.primaryColor}-500`, bg: `bg-${appTheme.primaryColor}-500` },
    { label: 'Red', class: 'text-red-500', bg: 'bg-red-500' },
    { label: 'Green', class: 'text-green-500', bg: 'bg-green-500' },
  ];

  return (
    <div className="flex flex-col h-full text-sm font-sans text-gray-300">
      {/* Tabs */}
      <div className="flex border-b border-[#333] bg-[#252526]">
        <button 
          onClick={() => setActiveTab('PROPS')}
          className={`flex-1 py-2 text-xs font-medium flex items-center justify-center gap-2 ${activeTab === 'PROPS' ? 'text-white border-b-2 border-blue-500 bg-[#1e1e1e]' : 'text-gray-500 hover:text-gray-300'}`}
        >
          <Palette size={14} /> Design
        </button>
        <button 
          onClick={() => setActiveTab('CONTEXT')}
          className={`flex-1 py-2 text-xs font-medium flex items-center justify-center gap-2 ${activeTab === 'CONTEXT' ? 'text-white border-b-2 border-blue-500 bg-[#1e1e1e]' : 'text-gray-500 hover:text-gray-300'}`}
        >
          <FileCode size={14} /> Context
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-6 bg-[#252526]">
        
        {activeTab === 'CONTEXT' ? (
           <div className="-m-4 h-full">
              <MCPPanel 
                files={mcpFiles} 
                setFiles={setMcpFiles} 
                setProjectHandle={setProjectHandle}
                onAutoLoadState={onAutoLoadState}
              />
           </div>
        ) : (
          <>
            {!selectedElement && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex items-center gap-2 text-gray-400 uppercase text-[10px] font-bold tracking-wider mb-2 border-b border-[#333] pb-1">
                  <Layers size={12} /> Canvas Settings
                </div>
                
                {/* Background Customization */}
                <div className="space-y-2">
                   <label className="text-xs text-gray-400 block">Background Color</label>
                   <div className="flex gap-2">
                      <input 
                        type="text" 
                        value={customBg}
                        onChange={(e) => setCustomBg(e.target.value)}
                        className="flex-1 bg-[#1e1e1e] border border-[#333] rounded px-2 py-1 text-xs text-white font-mono outline-none focus:border-blue-500"
                        placeholder="#ffffff"
                      />
                      <input 
                        type="color" 
                        value={customBg} 
                        onChange={(e) => { setCustomBg(e.target.value); setAppTheme({...appTheme, background: e.target.value}); }}
                        className="w-8 h-8 rounded cursor-pointer bg-transparent"
                      />
                      <button onClick={applyCustomBg} className="p-1 bg-[#333] rounded hover:bg-[#444] text-white">
                        <Check size={14} />
                      </button>
                   </div>
                   <div className="flex gap-2 mt-2">
                      <button onClick={() => { setCustomBg('#ffffff'); setAppTheme({...appTheme, background: '#ffffff'}); }} className="w-6 h-6 rounded-full bg-white border border-gray-400 shadow-sm" title="White"></button>
                      <button onClick={() => { setCustomBg('#09090b'); setAppTheme({...appTheme, background: '#09090b'}); }} className="w-6 h-6 rounded-full bg-[#09090b] border border-gray-600" title="Zinc Dark"></button>
                      <button onClick={() => { setCustomBg('#1e1e1e'); setAppTheme({...appTheme, background: '#1e1e1e'}); }} className="w-6 h-6 rounded-full bg-[#1e1e1e] border border-gray-600" title="VS Code Dark"></button>
                   </div>
                </div>

                <div className="space-y-2">
                   <label className="text-xs text-gray-400">Primary Accent</label>
                   <div className="grid grid-cols-5 gap-2">
                      {TAILWIND_COLORS.map(c => (
                        <button
                          key={c.name}
                          onClick={() => setAppTheme({ ...appTheme, primaryColor: c.class })}
                          className={`h-5 rounded border transition-transform ${appTheme.primaryColor === c.class ? 'ring-1 ring-white border-transparent scale-110' : 'border-[#444]'}`}
                        >
                            <div className={`w-full h-full rounded bg-${c.class}-600`}></div>
                        </button>
                      ))}
                   </div>
                </div>

                 <div className="flex items-center justify-between pt-2 border-t border-[#333]">
                   <span className="text-xs text-gray-400">Show Grid</span>
                   <input 
                     type="checkbox" 
                     checked={appTheme.gridVisible}
                     onChange={(e) => setAppTheme({...appTheme, gridVisible: e.target.checked})}
                     className="accent-blue-500"
                   />
                 </div>
              </div>
            )}

            {selectedElement && (
              <div className="space-y-5 animate-fade-in">
                <div className="flex items-center justify-between pb-2 border-b border-[#333]">
                   <span className="text-xs font-bold text-white flex items-center gap-2">
                      <MousePointerClick size={12} className="text-blue-500"/> 
                      {selectedElement.type}
                   </span>
                   <span className="text-[10px] font-mono text-gray-500 bg-[#1e1e1e] px-1 rounded">{selectedElement.id}</span>
                </div>

                {/* --- INTERACTION / EVENTS SECTION --- */}
                <div className="space-y-3 p-3 bg-yellow-900/10 border border-yellow-900/30 rounded-lg">
                    <label className="flex items-center gap-1.5 text-xs font-bold text-yellow-500 uppercase tracking-wide">
                        <Zap size={12}/> Interaction / Events
                    </label>
                    
                    <div className="space-y-2">
                        {/* On Click */}
                        {['BUTTON', 'IMAGE'].includes(selectedElement.type) && (
                            <div className="space-y-1">
                                <label className="text-[10px] text-gray-400 flex items-center gap-1">On Click Function</label>
                                <div className="flex items-center bg-[#1e1e1e] border border-[#333] rounded px-2">
                                    <span className="text-[10px] text-blue-400 font-mono">def</span>
                                    <input 
                                        type="text" 
                                        value={selectedElement.events?.onClick || ''}
                                        onChange={(e) => updateEvent('onClick', e.target.value)}
                                        placeholder="handle_click"
                                        className="flex-1 bg-transparent border-none outline-none text-xs text-yellow-200 font-mono py-1.5 px-2"
                                    />
                                    <span className="text-[10px] text-gray-500 font-mono">()</span>
                                </div>
                            </div>
                        )}

                        {/* On Change (Stateful inputs: Input, Switch, Checkbox, Slider) */}
                        {['INPUT', 'TEXTAREA', 'SLIDER', 'DROPDOWN', 'CHECKBOX', 'SWITCH'].includes(selectedElement.type) && (
                            <div className="space-y-1">
                                <label className="text-[10px] text-gray-400 flex items-center gap-1">On Change Function</label>
                                <div className="flex items-center bg-[#1e1e1e] border border-[#333] rounded px-2">
                                    <span className="text-[10px] text-blue-400 font-mono">def</span>
                                    <input 
                                        type="text" 
                                        value={selectedElement.events?.onChange || ''}
                                        onChange={(e) => updateEvent('onChange', e.target.value)}
                                        placeholder={['SWITCH', 'CHECKBOX'].includes(selectedElement.type) ? "on_toggle" : "on_change"}
                                        className="flex-1 bg-transparent border-none outline-none text-xs text-yellow-200 font-mono py-1.5 px-2"
                                    />
                                    <span className="text-[10px] text-gray-500 font-mono">
                                        {['SWITCH', 'CHECKBOX'].includes(selectedElement.type) ? "(checked)" : "(value)"}
                                    </span>
                                </div>
                                {['SWITCH', 'CHECKBOX'].includes(selectedElement.type) && (
                                    <p className="text-[10px] text-gray-500 italic ml-1">
                                        Receives boolean state (True/False)
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                <div className="space-y-2">
                   <label className="flex items-center gap-1 text-xs text-gray-400"><Type size={12}/> Content / Label</label>
                   <input 
                      type="text"
                      value={selectedElement.content}
                      onChange={(e) => onUpdateElement(selectedElement.id, { content: e.target.value })}
                      className="w-full bg-[#1e1e1e] border border-[#333] rounded px-2 py-1.5 text-xs text-white focus:border-blue-500 outline-none"
                   />
                </div>

                {/* --- TYPOGRAPHY / TEXT COLOR SECTION --- */}
                <div className="space-y-2">
                    <label className="flex items-center gap-1 text-xs text-gray-400"><Baseline size={12}/> Text Color</label>
                    <div className="flex gap-2 flex-wrap">
                        {TEXT_COLORS.map(c => (
                            <button
                                key={c.label}
                                onClick={() => updateTextColor(c.class)}
                                className={`w-6 h-6 rounded-full border border-gray-600 hover:border-white shadow-sm flex items-center justify-center ${c.bg}`}
                                title={c.label}
                            >
                                {c.class === '' && <span className="text-[8px] text-gray-500">Auto</span>}
                            </button>
                        ))}
                    </div>
                </div>

                {/* --- VARIANT SELECTOR --- */}
                {STYLE_VARIANTS[selectedElement.type] && (
                    <div className="space-y-2">
                        <label className="flex items-center gap-1 text-xs text-gray-400"><Box size={12}/> Style Variant</label>
                        <select 
                            className="w-full bg-[#1e1e1e] border border-[#333] rounded px-2 py-1.5 text-xs text-white outline-none focus:border-blue-500"
                            onChange={(e) => applyVariant(e.target.value)}
                        >
                            <option value="">Select a variant...</option>
                            {STYLE_VARIANTS[selectedElement.type].map(v => (
                                <option key={v.label} value={v.label}>
                                    {v.label}
                                </option>
                            ))}
                        </select>
                        <div className="flex gap-2 mt-1 flex-wrap">
                            {STYLE_VARIANTS[selectedElement.type].map(v => (
                                <button 
                                    key={v.label}
                                    onClick={() => applyVariant(v.label)}
                                    className="p-1.5 bg-[#333] hover:bg-[#444] rounded text-gray-300 border border-gray-600"
                                    title={v.label}
                                >
                                    {v.icon ? v.icon : <span className="text-[10px]">{v.label}</span>}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                <div className="space-y-2">
                   <label className="flex items-center gap-1 text-xs text-gray-400"><Palette size={12}/> Color Override</label>
                   <div className="grid grid-cols-5 gap-2 mb-2">
                      {TAILWIND_COLORS.map(c => (
                        <button
                          key={c.name}
                          onClick={() => updateElementColor(c.class)}
                          className="h-5 rounded border border-[#444] hover:border-white transition-colors"
                          title={`Color: ${c.name}`}
                        >
                            <div className={`w-full h-full rounded bg-${c.class}-600`}></div>
                        </button>
                      ))}
                   </div>
                </div>

                <div className="space-y-2">
                   <label className="flex items-center gap-1 text-xs text-gray-400"><Hash size={12}/> Layout</label>
                   <div className="grid grid-cols-2 gap-2">
                      <div className="relative">
                        <span className="absolute left-2 top-1.5 text-[10px] text-gray-500">W</span>
                        <input 
                           type="number"
                           value={selectedElement.width}
                           onChange={(e) => onUpdateElement(selectedElement.id, { width: parseInt(e.target.value) })}
                           className="w-full bg-[#1e1e1e] border border-[#333] rounded pl-6 py-1 text-xs text-white outline-none"
                        />
                      </div>
                      <div className="relative">
                        <span className="absolute left-2 top-1.5 text-[10px] text-gray-500">H</span>
                        <input 
                           type="number"
                           value={selectedElement.height}
                           onChange={(e) => onUpdateElement(selectedElement.id, { height: parseInt(e.target.value) })}
                           className="w-full bg-[#1e1e1e] border border-[#333] rounded pl-6 py-1 text-xs text-white outline-none"
                        />
                      </div>
                   </div>
                </div>

                <div className="space-y-2">
                   <label className="flex items-center gap-1 text-xs text-gray-400"><FileCode size={12}/> Custom Classes</label>
                   <textarea 
                      value={selectedElement.style}
                      onChange={(e) => onUpdateElement(selectedElement.id, { style: e.target.value })}
                      className="w-full h-20 bg-[#1e1e1e] border border-[#333] rounded px-2 py-1.5 text-[10px] font-mono text-gray-400 focus:text-white outline-none resize-none"
                   />
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
