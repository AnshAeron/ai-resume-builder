/**
 * AI Career Coach API Route
 * 
 * This endpoint uses Google Gemini API exclusively for AI-powered career coaching.
 * Default Model: gemini-1.5-pro (stable, production-ready)
 * Rate Limits (free tier): 60 RPM (Requests Per Minute), 1500 RPD (Requests Per Day)
 * 
 * Features:
 * - Personalized career guidance based on user resume context
 * - Context-aware follow-up suggestions
 * - Markdown-formatted responses for rich text display
 */

import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

// Google Gemini API configuration
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const GEMINI_FALLBACK_MODEL = 'gemini-2.0-flash';

// Initialize Gemini
const genAI = GEMINI_API_KEY ? new GoogleGenerativeAI(GEMINI_API_KEY) : null;

export async function POST(req: NextRequest) {
  let message = '';
  let resumeContext = '';
  
  try {
    const body = await req.json();
    message = body.message || '';
    resumeContext = body.resumeContext || '';

    if (!message) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      );
    }

    // Try Gemini first
    if (genAI && GEMINI_API_KEY) {
      try {
        const geminiResponse = await tryGemini(message, resumeContext);
        if (geminiResponse) {
          const suggestions = generateSuggestions(message, geminiResponse);
          return NextResponse.json({
            response: geminiResponse,
            suggestions,
          });
        }
      } catch (geminiError) {
        console.error('Gemini API Error:', geminiError);
      }
    }

    return NextResponse.json(
      { error: 'AI service unavailable. Please try again later.' },
      { status: 503 }
    );
  } catch (error: any) {
    console.error('API Error:', error);
    
    return NextResponse.json(
      { error: 'Failed to get AI response. Please try again.' },
      { status: 500 }
    );
  }
}

async function tryGemini(message: string, resumeContext: string): Promise<string | null> {
  if (!genAI || !GEMINI_API_KEY) return null;

  try {
    // Use configured Gemini model with fallback
    console.log(`[AI] Using Gemini model: ${GEMINI_MODEL}`);
    let model = genAI.getGenerativeModel({ model: GEMINI_MODEL });

    const systemPrompt = `You are an expert AI Career Coach with deep knowledge of:
- Software engineering career paths and transitions
- Technical skill development and learning strategies
- Interview preparation (technical, behavioral, system design)
- Salary negotiation and compensation analysis
- Resume optimization and ATS best practices
- Portfolio development and personal branding
- Industry trends and emerging technologies

${resumeContext ? `
User's Resume Context:
${resumeContext}

Use this information to provide personalized, actionable advice tailored to their specific background and goals.
` : ''}

Guidelines:
- Be encouraging but honest
- Provide specific, actionable recommendations
- Use examples and frameworks when helpful
- Keep responses concise but thorough (250-400 words)
- Format with markdown for readability`;

    const prompt = `${systemPrompt}\n\nUser Question: ${message}`;

    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    return text || null;
  } catch (error: any) {
    console.error('Gemini SDK error:', error);
    // Broader REST fallback across multiple free models and API versions
    const candidates = Array.from(new Set([
      GEMINI_MODEL,
      GEMINI_FALLBACK_MODEL,
      'gemini-2.5-flash',
      'gemini-2.0-flash',
      'gemini-2.0-flash-001',
      'gemini-2.5-flash-lite',
      'gemini-2.0-flash-lite-001',
      'gemini-2.0-flash-lite',
    ].filter(Boolean)));
    const rest = await tryRestCandidates(candidates, message, resumeContext);
    if (rest) return rest;
    return null;
  }
}

function buildPrompt(resumeContext: string, message: string) {
  const systemPrompt = `You are an expert AI Career Coach with deep knowledge of:\n- Software engineering career paths and transitions\n- Technical skill development and learning strategies\n- Interview preparation (technical, behavioral, system design)\n- Salary negotiation and compensation analysis\n- Resume optimization and ATS best practices\n- Portfolio development and personal branding\n- Industry trends and emerging technologies\n\n${resumeContext ? `\nUser's Resume Context:\n${resumeContext}\n\nUse this information to provide personalized, actionable advice tailored to their specific background and goals.\n` : ''}\n\nGuidelines:\n- Be encouraging but honest\n- Provide specific, actionable recommendations\n- Use examples and frameworks when helpful\n- Keep responses concise but thorough (250-400 words)\n- Format with markdown for readability`;
  return `${systemPrompt}\n\nUser Question: ${message}`;
}

async function callGeminiREST(modelName: string, apiVersion: 'v1' | 'v1beta', userMessage: string, resumeContext: string): Promise<string | null> {
  const url = `https://generativelanguage.googleapis.com/${apiVersion}/models/${modelName}:generateContent?key=${GEMINI_API_KEY}`;
  const prompt = buildPrompt(resumeContext, userMessage);
  const body = { contents: [{ role: 'user', parts: [{ text: prompt }] }] };

  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`REST ${apiVersion} error: ${res.status} ${res.statusText} - ${errText}`);
  }
  const json = await res.json();
  const parts = json?.candidates?.[0]?.content?.parts || [];
  const text = parts.map((p: any) => p.text).filter(Boolean).join('\n');
  return text || null;
}

async function tryRestCandidates(models: string[], message: string, resumeContext: string): Promise<string | null> {
  for (const model of models) {
    for (const apiVersion of ['v1', 'v1beta'] as const) {
      try {
        console.warn(`[AI] Trying REST ${apiVersion} model: ${model}`);
        const text = await callGeminiREST(model, apiVersion, message, resumeContext);
        if (text) return text;
      } catch (e: any) {
        const msg = String(e?.message || e);
        // Continue trying next candidate on 404 or other errors
        if (msg.includes('404')) {
          continue;
        }
        // For rate limits or transient errors, still continue to next
        continue;
      }
    }
  }
  try {
    const v1 = await listAvailableModels('v1');
    const v1b = await listAvailableModels('v1beta');
    console.warn('[AI] No model succeeded. Available models (v1):', v1?.slice(0, 10));
    console.warn('[AI] Available models (v1beta):', v1b?.slice(0, 10));
  } catch {}
  return null;
}

async function listAvailableModels(apiVersion: 'v1' | 'v1beta'): Promise<string[] | null> {
  const url = `https://generativelanguage.googleapis.com/${apiVersion}/models?key=${GEMINI_API_KEY}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const json = await res.json();
  const names: string[] = (json?.models || []).map((m: any) => m?.name || '').filter(Boolean);
  return names;
}

function generateSuggestions(userMessage: string, aiResponse: string): string[] {
  const lowerMessage = userMessage.toLowerCase();
  const lowerResponse = aiResponse.toLowerCase();

  // Context-aware suggestions based on conversation topics
  if (lowerMessage.includes('interview') || lowerResponse.includes('interview')) {
    return [
      'What are common technical interview questions?',
      'How to prepare for system design interviews?',
      'Practice behavioral interview questions',
    ];
  }

  if (lowerMessage.includes('salary') || lowerMessage.includes('negotiate')) {
    return [
      'Research market salary rates',
      'Create a negotiation script',
      'Evaluate total compensation package',
    ];
  }

  if (lowerMessage.includes('transition') || lowerMessage.includes('career change')) {
    return [
      'Create a transition roadmap',
      'Identify transferable skills',
      'Build portfolio projects',
    ];
  }

  if (lowerMessage.includes('resume') || lowerMessage.includes('cv')) {
    return [
      'Optimize resume for ATS',
      'Add quantifiable achievements',
      'Improve resume structure',
    ];
  }

  if (lowerMessage.includes('skill') || lowerMessage.includes('learn')) {
    return [
      'Create a learning plan',
      'Find online courses',
      'Build practice projects',
    ];
  }

  // Default suggestions
  return [
    'How can I improve my resume?',
    'Plan my career progression',
    'Prepare for interviews',
  ];
}
