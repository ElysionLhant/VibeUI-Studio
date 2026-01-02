# VibeUI Studio

**VibeUI Studio** is a professional-grade, AI-native prototyping environment designed for Python and Web developers. It bridges the gap between visual design and backend logic by combining a drag-and-drop canvas with an autonomous LLM layout engine.

![VibeUI Interface](https://via.placeholder.com/800x450.png?text=VibeUI+Studio+Interface)

## ⚡ The Philosophy

Building UI often involves a disconnect: you either write tedious boilerplate code to visualize a button, or use a drag-and-drop tool that generates unreadable "spaghetti code."

VibeUI solves this by acting as a **Smart Bridge**:
1.  **Visual Draft:** You (or the AI) place elements visually.
2.  **Logic Bind:** You map interactions (clicks, inputs) to function names.
3.  **Context Aware:** You feed your existing backend code or entire project folder to the AI.
4.  **Code Gen:** The AI generates clean, class-based Python code or modern Web components (React/Vue) with logic handlers wired up.

## 🚀 Key Features

### 1. Autonomous AI Layout Engine
VibeUI isn't just a chatbot. It's a **Layout Engine**.
*   **Drafting Mode:** Give high-level instructions like *"Create a dashboard for a CRM system"* or *"Add a login form on the right."* The AI will invent the necessary components, group them into Containers, and calculate precise X/Y coordinates.
*   **Prompt-Driven Styling:** Use natural language to apply Tailwind-based styles.

### 2. Logic & Event Binding
Don't just design the "Skin"; design the "Skeleton."
*   **Interaction Panel:** Select any element and define event handlers directly (e.g., `onClick` -> `login_user`).
*   **Visual Indicators:** Elements with bound logic display a **Lightning Bolt (⚡)** icon on the canvas.
*   **Stub Generation:** The exported code automatically includes method stubs and connects signals/commands.

### 3. Intelligent Context Awareness (MCP)
VibeUI respects your token budget.
*   **Project Folder Loading:** Load your entire local project folder.
*   **Smart Compression:** Large Python files are **automatically optimized**. The system strips function bodies, retaining only signatures to let the LLM "see" your API surface.

### 4. Multi-Framework Export
Generate code for your ecosystem:
*   **Python:** Tkinter, PyQt6, Textual.
*   **Web:** React (Tailwind+TSX), Vue 3 (SFC), HTML (CDN).

### 5. Live Sync (VS Code Workflow)
Seamlessly integrate with your local development environment using a `vibeui_state.json` file.

## 🛠 Installation & Setup

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/your-username/vibeui.git
    cd vibeui
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Run Development Server:**
    ```bash
    npm run dev
    ```

---
*Built with React 19, TypeScript, TailwindCSS, and Google GenAI SDK.*
