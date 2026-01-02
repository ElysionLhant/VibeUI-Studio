
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { UIElement, ElementType, LLMConfig } from "../types";

// Helper to clean JSON string from LLM response (handles Markdown blocks)
const extractJson = (text: string): string => {
  const match = text.match(/```json\n([\s\S]*?)\n```/);
  if (match) return match[1];
  // Fallback for just code block
  const match2 = text.match(/```\n([\s\S]*?)\n```/);
  if (match2) return match2[1];
  return text;
};

// Schema Definition (Used for Gemini, effectively simulates structure for Local)
const elementSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    type: { type: Type.STRING, enum: Object.values(ElementType) },
    x: { type: Type.NUMBER, description: "X coordinate on a 800x600 canvas" },
    y: { type: Type.NUMBER, description: "Y coordinate on a 800x600 canvas" },
    width: { type: Type.NUMBER },
    height: { type: Type.NUMBER },
    content: { type: Type.STRING, description: "Text content, label, or placeholder. For IMAGE, this is the filename." },
    style: { type: Type.STRING, description: "Tailwind CSS class strings. Be creative." },
    events: {
        type: Type.OBJECT,
        properties: {
            onClick: { type: Type.STRING, description: "Function name for click event" },
            onChange: { type: Type.STRING, description: "Function name for change event" },
            onSubmit: { type: Type.STRING, description: "Function name for submit event" }
        }
    }
  },
  required: ["id", "type", "x", "y", "width", "height", "content", "style"],
};

const uiResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    elements: {
      type: Type.ARRAY,
      items: elementSchema,
    },
    thoughtProcess: { type: Type.STRING },
  },
  required: ["elements"],
};

// --- API Implementation ---

const callGemini = async (systemInstruction: string, userContent: string, config: LLMConfig) => {
  const finalApiKey = config.apiKey || process.env.API_KEY || '';
  if (!finalApiKey) throw new Error("No Gemini API Key provided in settings or env.");
  
  const ai = new GoogleGenAI({ apiKey: finalApiKey });
  
  const response = await ai.models.generateContent({
    model: config.model || 'gemini-3-flash-preview',
    contents: userContent,
    config: {
      systemInstruction: systemInstruction,
      responseMimeType: "application/json",
      responseSchema: uiResponseSchema,
      temperature: config.temperature,
      thinkingConfig: config.thinkingBudget > 0 ? { thinkingBudget: config.thinkingBudget } : undefined,
    },
  });
  
  return JSON.parse(response.text || "{}");
};

const callLocalLLM = async (systemInstruction: string, userContent: string, config: LLMConfig) => {
  const baseUrl = config.baseUrl.replace(/\/+$/, ''); // Remove trailing slash
  const url = `${baseUrl}/chat/completions`;
  
  // Local LLMs often need strict prompting for JSON since they might ignore 'response_format' schema
  const jsonInstruction = `
    IMPORTANT: You MUST return valid JSON only. 
    The JSON structure matches: { elements: [{ id, type, x, y, width, height, content, style, events: { onClick... } }], thoughtProcess: string }.
    Do not add conversational text outside the JSON.
  `;

  const payload = {
    model: config.model,
    messages: [
      { role: "system", content: systemInstruction + jsonInstruction },
      { role: "user", content: userContent }
    ],
    temperature: config.temperature,
    // Attempt standard JSON mode (supported by Ollama/LM Studio latest versions)
    response_format: { type: "json_object" } 
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Local LLM Error (${res.status}): ${err}`);
  }

  const data = await res.json();
  const rawText = data.choices?.[0]?.message?.content || "{}";
  const cleanJson = extractJson(rawText);
  return JSON.parse(cleanJson);
};

// --- Public Methods ---

export const generateLayout = async (
  prompt: string, 
  currentElements: UIElement[], 
  contextFiles: string,
  config: LLMConfig
): Promise<{ elements: UIElement[], thoughts: string }> => {
  
  const systemInstruction = `
    You are an autonomous AI UI Designer & Layout Engine.
    You have absolute control over an 800x600 canvas.
    
    YOUR GOAL:
    1. Interpret the user's natural language request (e.g., "Create a dashboard", "Add a login form").
    2. DRAFTING MODE: If the user describes a high-level concept, you must INVENT the necessary elements (Input fields, Buttons, Headers, Containers).
    3. LAYOUT: You must calculate precise X, Y, Width, Height coordinates. Do not stack elements on top of each other. Use "CONTAINER" types to group related items visually.
    4. BINDING: Look at the provided 'CONTEXT' (Python/Web definitions). If a UI element triggers an action (e.g. "Login Button"), try to find a matching function signature in the Context (e.g., 'login_user') and assign it to 'events.onClick'.
    
    Supported Types: BUTTON, INPUT, LABEL, CONTAINER, IMAGE, CHECKBOX, TEXTAREA, SWITCH, SLIDER, PROGRESS, DROPDOWN.
    Style: Use Tailwind CSS classes for 'style'.
    
    CONTEXT (Stub Definitions): 
    ${contextFiles || "No external context provided."}
  `;

  const userContent = `
    Request: "${prompt}"
    Current Canvas State: ${JSON.stringify(currentElements)}
    
    Instructions:
    - If I asked to "Add" something, keep existing elements and append new ones.
    - If I asked to "Redesign" or "Clear", you can remove elements.
    - Return the fully updated JSON list of elements.
  `;

  try {
    if (config.provider === 'gemini') {
      const result = await callGemini(systemInstruction, userContent, config);
      return { elements: result.elements || [], thoughts: result.thoughtProcess || "Done." };
    } else {
      const result = await callLocalLLM(systemInstruction, userContent, config);
      return { elements: result.elements || [], thoughts: result.thoughtProcess || "Done." };
    }
  } catch (error) {
    console.error("LLM Generation Error:", error);
    throw error;
  }
};

const callCodeGeneration = async (prompt: string, config: LLMConfig): Promise<string> => {
    if (config.provider === 'gemini') {
        const finalApiKey = config.apiKey || process.env.API_KEY || '';
        if (!finalApiKey) throw new Error("No Gemini API Key provided.");
        const ai = new GoogleGenAI({ apiKey: finalApiKey });
        
        const modelToUse = config.model.includes('flash') ? 'gemini-3-pro-preview' : config.model;
        const response = await ai.models.generateContent({
          model: modelToUse,
          contents: prompt,
        });
        return response.text || "# Error";
    } else {
        const baseUrl = config.baseUrl.replace(/\/+$/, '');
        const res = await fetch(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: config.model,
            messages: [{ role: "user", content: prompt }],
            temperature: 0.2
          })
        });
        const data = await res.json();
        let text = data.choices?.[0]?.message?.content || "# Error";
        return text.replace(/```[a-zA-Z]*\n?/g, '').replace(/```/g, '');
    }
};

export const generateCodeExport = async (
  elements: UIElement[],
  targetLib: string,
  contextFiles: string,
  config: LLMConfig
): Promise<string> => {
  const prompt = `
    Convert this UI JSON to Python (${targetLib}).
    JSON: ${JSON.stringify(elements)}
    Context (Signatures Only): ${contextFiles}
    
    Rules:
    - Return ONLY raw Python code. No Markdown.
    - Class-Based Structure: Wrap the code in a class.
    - Layout: Respect X, Y, Width, Height. (Tkinter: place, PyQt: setGeometry).
    
    Event Binding Rules:
    1. 'events.onClick' (Button): Bind to command/clicked signal.
    2. 'events.onChange' (Switch/Checkbox/Input): 
       - If bound, ensure the callback receives the new value if the framework supports it easily. 
       - OR ensure the callback logic retrieves the current variable state (e.g. var.get()).
       - Example stub: 'def on_toggle(self): print(self.switch_var.get())'
    
    Styling: Map JSON 'style' to library-specific styling.
    - Handle 'flex-row-reverse' for Switches/Checkboxes by adjusting the layout of the Label vs the Widget if composed, or using specific framework alignment flags.
  `;
  return callCodeGeneration(prompt, config);
};

export const generateWebExport = async (
  elements: UIElement[],
  framework: 'react' | 'vue' | 'html',
  config: LLMConfig
): Promise<string> => {
    let prompt = "";
    
    if (framework === 'react') {
        prompt = `
        Convert this UI JSON to a React Functional Component (Tailwind + TSX).
        JSON: ${JSON.stringify(elements)}
        
        Rules:
        - Return ONLY raw code. No Markdown.
        - Export default function 'GeneratedComponent'.
        - Use 'className' for styles (Map JSON 'style' directly).
        - Use inline absolute positioning.
        
        Event Binding:
        - Buttons: onClick={handleSubmit}
        - Inputs: onChange={(e) => handleInput(e.target.value)}
        - Switch/Checkbox: 
          - State must be managed (useState).
          - onChange={(e) => handleToggle(e.target.checked)} (Pass boolean!)
        
        Structure:
          export default function GeneratedComponent() {
            // State & Handlers
            return ( ... )
          }
        `;
    } else if (framework === 'vue') {
        prompt = `
        Convert this UI JSON to a Vue 3 SFC (Single File Component).
        JSON: ${JSON.stringify(elements)}
        
        Rules:
        - Return ONLY raw code. No Markdown.
        - Use <script setup>.
        - Use 'class' for Tailwind styles.
        
        Event Binding:
        - Buttons: @click="handleClick"
        - Inputs: @input="handleInput($event.target.value)"
        - Switch/Checkbox: 
          - Use v-model="someState"
          - @change="handleToggle($event.target.checked)" (Pass boolean!)
        `;
    } else {
        prompt = `
        Convert this UI JSON to HTML (Tailwind CDN).
        JSON: ${JSON.stringify(elements)}
        Rules:
        - Raw HTML only.
        - Scripts in <head>.
        - Events: onclick="console.log(...)" or onchange="console.log(this.checked)" for switches.
        `;
    }

    return callCodeGeneration(prompt, config);
};
