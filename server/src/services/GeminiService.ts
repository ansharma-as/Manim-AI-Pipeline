import { GoogleGenerativeAI } from "@google/generative-ai";
import type { GenerationResult } from "../types.js";

export class GeminiService {
  private model;

  constructor(apiKey: string, modelName: string) {
    const client = new GoogleGenerativeAI(apiKey);
    this.model = client.getGenerativeModel({ model: modelName });
  }

  async generateManimCode(prompt: string): Promise<GenerationResult> {
    const system = this.buildSystemPrompt();
    const fullPrompt = `${system}\nUser request: ${prompt}`;
    const res = await this.model.generateContent({ contents: [{ role: 'user', parts: [{ text: fullPrompt }] }] });
    const text = res.response.text();
    return { code: this.extractCode(text), reasoning: text };
  }

  async fixManimCode(code: string, error: string, prompt: string): Promise<GenerationResult> {
    const system = this.buildSystemPrompt();

    const isLatexError = error.includes("'latex'") ||
                         error.includes("tex_to_svg_file") ||
                         error.includes("compile_tex") ||
                         error.includes("DecimalNumber") ||
                         error.includes("add_coordinates");

    let repair = `The previous attempt failed with this Python traceback. Provide a corrected Manim CE script.\n\n`;

    if (isLatexError) {
      repair += `IMPORTANT: The error is LaTeX-related. LaTeX is NOT available in this environment.\n` +
                `You MUST avoid all LaTeX-dependent features:\n` +
                `- Remove .add_coordinates() calls\n` +
                `- Replace Tex/MathTex with Text()\n` +
                `- Replace axis labels with manually positioned Text() objects\n` +
                `- Use only basic Text() for all text rendering\n\n`;
    }

    repair += `Traceback:\n${error}\n\nOriginal user request: ${prompt}\n`;

    const content = [
      { role: 'user', parts: [{ text: system }] },
      { role: 'user', parts: [{ text: 'Previous code:' }] },
      { role: 'user', parts: [{ text: `\n\n${code}` }] },
      { role: 'user', parts: [{ text: repair }] },
    ];
    const res = await this.model.generateContent({ contents: content });
    const text = res.response.text();
    return { code: this.extractCode(text), reasoning: text };
  }

  private extractCode(text: string): string {
    const fence = text.match(/```(?:python)?\n([\s\S]*?)```/i);
    if (fence && fence[1]) return fence[1].trim();
    return text.trim();
  }

  private buildSystemPrompt(): string {
    return [
      'You are an expert Python developer generating Manim Community Edition code.',
      'Requirements:',
      '- Output a single Python script that runs with `manim` CLI.',
      '- Define a Scene subclass named `AI_Scene` as the entry point.',
      '- Do not use external assets; generate everything procedurally.',
      '- Avoid network calls, file I/O, and imports beyond manim.',
      '- Ensure code completes under 60 seconds at low quality.',
      '- Use deterministic constructs and sensible defaults.',
      '',
      'CRITICAL - LaTeX-free requirements:',
      '- NEVER use .add_coordinates() method on axes.',
      '- NEVER use Tex, MathTex, or any LaTeX-based text objects.',
      '- NEVER use get_x_axis_label() or get_y_axis_label() methods.',
      '- Use Text() objects only (from manim import Text).',
      '- For axis labels, manually position Text() objects near axes.',
      '- Avoid DecimalNumber if it triggers LaTeX rendering.',
      '- If you need mathematical symbols, use Unicode characters in Text().',
      '',
      'Return ONLY the Python code in a fenced block.'
    ].join('\n');
  }
}

