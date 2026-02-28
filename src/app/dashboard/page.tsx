"use client";

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Cpu, Zap, Leaf, Activity, ChevronRight, CheckCircle,
  Settings2, Bot, Play, Send, Copy, AlertTriangle, AlertCircle
} from 'lucide-react';
import Editor from 'react-simple-code-editor';
// @ts-ignore
import Prism from 'prismjs';
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-c';
import 'prismjs/components/prism-cpp';
import 'prismjs/components/prism-python';
import 'prismjs/themes/prism-twilight.css'; // dark theme
import ReactMarkdown from 'react-markdown';

import {
  detectHardware,
  fetchInitialProfile,
  fetchOptimizedProfile,
  generateGreenReport,
} from '@/lib/mockApi';
import { sendMessageToGemini, ChatMessage, AppContext } from '@/lib/geminiChat';

type AppState = 'initial' | 'profiling' | 'profiled' | 'optimizing' | 'optimized';

export default function EcoflowApp() {
  const [appState, setAppState] = useState<AppState>('initial');

  // Hardware State
  const [hwMode, setHwMode] = useState<'auto' | 'manual'>('manual');
  const [isDetectingHw, setIsDetectingHw] = useState(false);
  const [hwSpecs, setHwSpecs] = useState({ cpuModel: '', cores: 0, tdp: 0 });

  // Code State
  const [code, setCode] = useState('// Paste your C++ or Python code here\n\nvoid compute() {\n  // your standard naive loop\n}');

  // Profiling State
  const [initialStats, setInitialStats] = useState<any>(null);
  const [optStats, setOptStats] = useState<any>(null);
  const [explanation, setExplanation] = useState("");
  const [greenReport, setGreenReport] = useState("");

  // Chat State
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { role: 'bot', content: "Hello! I am EcoBot. Let's green-ify your workload." }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isFallback, setIsFallback] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isTyping]);

  // Derived Math
  const calculateGreenImpact = (
    predTimeSec: number,
    tdpW: number = 105.0,
    cpuUtilFactor: number = 0.85,
    memoryPenaltyW: number = 8.0,
    carbonIntensity: number = 0.73 // kg CO2 per kWh
  ) => {
    // 1. CPU dynamic energy
    const cpuDynamicJ = predTimeSec * tdpW * cpuUtilFactor;

    // 2. Memory/cache penalty
    const memoryCorrectionJ = predTimeSec * memoryPenaltyW;

    const totalJ = cpuDynamicJ + memoryCorrectionJ;
    const kwh = totalJ / 3600000.0;
    const co2Kg = kwh * carbonIntensity;
    const co2G = co2Kg * 1000;

    return {
      energyJoules: totalJ,
      cpuDynamicJ,
      memoryCorrectionJ,
      kwh,
      co2Grams: co2G,
      co2Kg
    };
  };

  // Handlers
  const handleAutoDetect = async () => {
    setHwMode('auto');
    setIsDetectingHw(true);
    const specs: any = await detectHardware();
    setHwSpecs(specs);
    setIsDetectingHw(false);
  };

  const handleProfile = async () => {
    if (!hwSpecs.tdp) {
      alert("Please enter a TDP value first.");
      return;
    }
    setAppState('profiling');
    const result: any = await fetchInitialProfile(code);

    const impact = calculateGreenImpact(result.time, hwSpecs.tdp);

    setInitialStats({ ...result, ...impact });
    setExplanation(`Analyzing bottleneck... Found issues: ${result.classification}. This causes CPU stalls and wastes energy. Energy breakdown: CPU Dynamic ${impact.cpuDynamicJ.toFixed(1)}J | Cache Penalty: ${impact.memoryCorrectionJ.toFixed(1)}J`);
    setAppState('profiled');
  };

  const handleGreenify = async () => {
    setAppState('optimizing');
    const result: any = await fetchOptimizedProfile(code);

    const impact = calculateGreenImpact(result.time, hwSpecs.tdp, 0.95, 2.0); // optimized utilizes CPU better, lower memory penalty

    setOptStats({ ...result, ...impact });
    setCode(result.optimizedCode); // swap code

    // Generate Report
    const reportData = {
      originalTime: initialStats?.time,
      newTime: result.time,
      savedEnergy: (initialStats?.energyJoules || 0) - impact.energyJoules,
      savedCarbon: (initialStats?.co2Grams || 0) - impact.co2Grams
    };
    const report: any = await generateGreenReport(reportData, result.classification);
    setGreenReport(report);

    setAppState('optimized');
  };

  const sendChatMessage = async () => {
    if (!chatInput.trim() || isTyping) return;
    const userMsg = chatInput;
    const updatedMessages: ChatMessage[] = [...chatMessages, { role: 'user', content: userMsg }];
    setChatMessages(updatedMessages);
    setChatInput('');
    setIsTyping(true);
    setIsFallback(false);

    try {
      const appContext: AppContext = {
        appState,
        cpuModel: hwSpecs.cpuModel,
        cores: hwSpecs.cores,
        tdp: hwSpecs.tdp,
        code: code.slice(0, 500),
        profilingClassification: initialStats?.classification,
        optimizationClassification: optStats?.classification,
      };

      const { reply, isFallback: usedFallback } = await sendMessageToGemini(
        updatedMessages,
        appContext
      );

      setChatMessages(prev => [...prev, { role: 'bot', content: reply }]);
      if (usedFallback) setIsFallback(true);
    } catch (error) {
      console.error('[EcoBot] Unexpected chat error:', error);
      setChatMessages(prev => [
        ...prev,
        { role: 'bot', content: "I'm having trouble connecting right now. Please try again in a moment!" },
      ]);
      setIsFallback(true);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#030712] text-gray-100 font-sans selection:bg-emerald-500/30 overflow-x-hidden relative flex">

      {/* Main Content Area */}
      <main className={`flex-1 p-6 lg:p-12 transition-all duration-300 ${chatOpen ? 'mr-80' : ''}`}>

        {/* Header */}
        <header className="mb-12 flex justify-between items-center bg-gray-900/40 p-6 rounded-2xl border border-gray-800/60 backdrop-blur-md">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight flex items-center gap-3">
              <Leaf className="w-10 h-10 text-emerald-400 drop-shadow-[0_0_15px_rgba(52,211,153,0.8)]" />
              Eco<span className="text-emerald-400">flow</span>
            </h1>
            <p className="text-gray-400 mt-2 text-sm font-mono tracking-wide">Hardware-Aware AI Optimizer for Green HPC</p>
          </div>
          <button
            onClick={() => setChatOpen(!chatOpen)}
            className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 px-4 py-2 rounded-full text-sm font-medium transition-colors border border-gray-700"
          >
            <Bot className="w-4 h-4 text-emerald-400" />
            {chatOpen ? 'Hide EcoBot' : 'Ask EcoBot'}
          </button>
        </header>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">

          {/* Left Column: Config & Code */}
          <div className="xl:col-span-6 space-y-8">

            {/* Step 1: System Specs */}
            <section className="bg-gray-900/50 border border-gray-800 p-6 rounded-2xl relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-1 h-full bg-blue-500/50 group-hover:bg-blue-400 transition-colors" />
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <Settings2 className="w-5 h-5 text-blue-400" />
                    System Specifications
                  </h2>
                  <p className="text-sm text-gray-400 mt-1">Configure target architecture for precise optimization.</p>
                </div>
                <div className="flex bg-gray-950 rounded-lg p-1 border border-gray-800">
                  <button
                    onClick={handleAutoDetect}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${hwMode === 'auto' ? 'bg-blue-500/20 text-blue-400 shadow-[0_0_10px_rgba(59,130,246,0.3)]' : 'text-gray-400 hover:text-gray-200'}`}
                  >
                    Auto-Detect
                  </button>
                  <button
                    onClick={() => setHwMode('manual')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all ${hwMode === 'manual' ? 'bg-gray-800 text-white' : 'text-gray-400 hover:text-gray-200'}`}
                  >
                    Manual
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs text-gray-400 uppercase tracking-wider font-semibold">CPU Model</label>
                  <input
                    type="text"
                    value={hwSpecs.cpuModel}
                    onChange={e => setHwSpecs({ ...hwSpecs, cpuModel: e.target.value })}
                    placeholder={isDetectingHw ? "Detecting..." : "e.g. Ryzen 9"}
                    disabled={isDetectingHw}
                    className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-sm focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 outline-none transition-all disabled:opacity-50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-gray-400 uppercase tracking-wider font-semibold">Cores</label>
                  <input
                    type="number"
                    value={hwSpecs.cores || ''}
                    onChange={e => setHwSpecs({ ...hwSpecs, cores: parseInt(e.target.value) || 0 })}
                    placeholder="e.g. 16"
                    disabled={isDetectingHw}
                    className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-sm focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/50 outline-none transition-all"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-emerald-400 uppercase tracking-wider font-semibold flex items-center gap-1">
                    <Zap className="w-3 h-3" /> TDP (Watts)
                  </label>
                  <input
                    type="number"
                    value={hwSpecs.tdp || ''}
                    onChange={e => setHwSpecs({ ...hwSpecs, tdp: parseInt(e.target.value) || 0 })}
                    placeholder="e.g. 170"
                    disabled={isDetectingHw}
                    className="w-full bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 text-sm focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 outline-none transition-all"
                  />
                </div>
              </div>
            </section>

            {/* Step 2: Code Workspace */}
            <section className="bg-gray-900/50 border border-gray-800 rounded-2xl overflow-hidden flex flex-col relative group">
              <div className="absolute top-0 left-0 w-1 h-full bg-purple-500/50 group-hover:bg-purple-400 transition-colors z-10" />
              <div className="bg-gray-950 border-b border-gray-800 px-4 py-3 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
                  <div className="w-3 h-3 rounded-full bg-yellow-500/80"></div>
                  <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
                  <span className="ml-2 text-xs font-mono text-gray-500">compute_kernel.cpp</span>
                </div>
                {appState === 'optimized' && (
                  <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-1 rounded border border-emerald-500/30 flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" /> Optimized Template Applied
                  </span>
                )}
              </div>

              <div className="relative font-mono text-sm editor-container bg-[#141414]">
                <Editor
                  value={code}
                  onValueChange={c => setCode(c)}
                  highlight={c => Prism.highlight(c, Prism.languages.cpp, 'cpp')}
                  padding={24}
                  style={{
                    fontFamily: 'var(--font-mono), monospace',
                    fontSize: 14,
                    minHeight: '300px',
                  }}
                  disabled={appState === 'optimizing' || appState === 'profiling'}
                />

                {/* Overlays for states */}
                <AnimatePresence>
                  {(appState === 'profiling' || appState === 'optimizing') && (
                    <motion.div
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className="absolute inset-0 bg-gray-950/80 backdrop-blur-sm flex flex-col items-center justify-center z-20"
                    >
                      <div className="w-16 h-16 relative">
                        <div className="absolute inset-0 border-t-2 border-emerald-400 rounded-full animate-spin"></div>
                        <div className="absolute inset-2 border-r-2 border-blue-400 rounded-full animate-spin-reverse"></div>
                      </div>
                      <p className="mt-4 text-emerald-400 font-mono text-sm tracking-widest uppercase">
                        {appState === 'profiling' ? 'Analyzing CPU Instructions...' : 'Applying Zen 4 Optimizations...'}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Action Bar */}
              <div className="bg-gray-900 border-t border-gray-800 p-4 flex justify-between items-center">
                <div className="text-sm text-gray-400">
                  {appState === 'initial' && "Ready to analyze."}
                  {appState === 'profiled' && "Inefficiencies detected. Ready to optimize."}
                  {appState === 'optimized' && "Code green-ified!"}
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={handleProfile}
                    disabled={appState !== 'initial'}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-semibold border border-gray-700"
                  >
                    <Activity className="w-4 h-4 text-purple-400" />
                    Profile Code
                  </button>

                  {appState === 'profiled' && (
                    <motion.button
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      onClick={handleGreenify}
                      className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-gray-950 font-bold transition-all neon-pulse"
                    >
                      <Leaf className="w-4 h-4" />
                      Greenify Code
                    </motion.button>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Dashboard & Reports */}
          <div className="xl:col-span-6 space-y-8">

            {/* Initial Profile Result */}
            <AnimatePresence>
              {
                appState !== 'initial' && appState !== 'profiling' && initialStats && (
                  <motion.section
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gray-900/50 border border-gray-800 rounded-2xl p-6 relative group"
                  >
                    <div className="absolute top-0 left-0 w-1 h-full bg-orange-500/50 group-hover:bg-orange-400 transition-colors" />
                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-orange-400" />
                      Baseline Profiling
                    </h3>

                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div className="bg-gray-950 border border-gray-800 p-4 rounded-xl">
                        <div className="text-gray-500 text-xs font-semibold uppercase tracking-wider mb-1">Compute Time</div>
                        <div className="text-2xl font-mono text-gray-200">{initialStats.time}s</div>
                      </div>
                      <div className="bg-gray-950 border border-gray-800 p-4 rounded-xl">
                        <div className="text-gray-500 text-xs font-semibold uppercase tracking-wider mb-1">Energy Burn</div>
                        <div className="text-2xl font-mono text-orange-400">{Math.round(initialStats.energyJoules)} J</div>
                      </div>
                    </div>

                    <div className="bg-gray-950 border border-gray-800 p-4 rounded-xl mb-4">
                      <span className="text-xs font-mono text-orange-400/80 uppercase tracking-widest">{initialStats.classification}</span>
                      <p className="text-sm text-gray-300 mt-2 leading-relaxed">{explanation}</p>
                    </div>
                  </motion.section>
                )
              }
            </AnimatePresence >

            {/* Post-Optimization Dashboard */}
            <AnimatePresence>
              {
                appState === 'optimized' && optStats && (
                  <motion.section
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-gradient-to-br from-gray-900 to-gray-900/50 border border-emerald-500/30 rounded-2xl p-6 relative overflow-hidden"
                  >
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-400 to-blue-500" />
                    <h3 className="text-lg font-bold mb-6 flex items-center gap-2 text-emerald-400">
                      <Leaf className="w-5 h-5" />
                      Green Impact
                    </h3>

                    <div className="space-y-4 mb-6">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-400">Speedup</span>
                        <span className="text-xl font-mono font-bold text-white">{(initialStats.time / optStats.time).toFixed(1)}x</span>
                      </div>
                      <div className="w-full h-px bg-gray-800"></div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-400">Energy Saved</span>
                        <span className="text-xl font-mono font-bold text-emerald-400">
                          {Math.round(initialStats.energyJoules - optStats.energyJoules)} J
                        </span>
                      </div>
                      <div className="w-full h-px bg-gray-800"></div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-400">Carbon Offset</span>
                        <span className="text-xl font-mono font-bold text-emerald-400">
                          {(initialStats.co2Grams - optStats.co2Grams).toFixed(2)} gCO₂
                        </span>
                      </div>
                    </div>

                    {/* Detailed Green Report & Technical Breakdown */}
                    <div className="mt-8">
                      <h4 className="text-sm font-bold text-gray-300 uppercase tracking-widest mb-4">Technical Optimization Analysis</h4>

                      <div className="space-y-4 mb-6">
                        <div className="bg-gray-950/50 border border-gray-800 rounded-xl p-4">
                          <h5 className="text-emerald-400 font-bold mb-2 flex items-center gap-2">
                            <Cpu className="w-4 h-4" /> What Changed in the Code
                          </h5>
                          <p className="text-sm text-gray-400 leading-relaxed">
                            The naive matrix loop was replaced with a <strong className="text-gray-200">Cache-Tiled iteration strategy</strong>. The nested loops were broken into 64x64 blocks designed to fit entirely within the 1MB L2 cache of the AMD Zen 4 architecture.
                          </p>
                        </div>

                        <div className="bg-gray-950/50 border border-gray-800 rounded-xl p-4">
                          <h5 className="text-blue-400 font-bold mb-2 flex items-center gap-2">
                            <Zap className="w-4 h-4" /> How it Saves Energy
                          </h5>
                          <p className="text-sm text-gray-400 leading-relaxed">
                            By tiling the data, the CPU performs computations on data already in the fast L2 cache instead of constantly fetching from main RAM. This removes the <strong className="text-gray-200">Memory Correction Penalty</strong>, dropping the wattage draw and allowing the CPU to feed data to the GPU immediately without stalling.
                          </p>
                        </div>
                      </div>

                      <div className="border border-gray-800 rounded-xl bg-gray-950 overflow-hidden">
                        <div className="bg-gray-900 px-4 py-2 border-b border-gray-800 flex justify-between items-center text-xs">
                          <span className="text-gray-400 font-mono">ESG_Report.md</span>
                          <button
                            onClick={() => navigator.clipboard.writeText(greenReport)}
                            className="flex items-center gap-1 text-gray-500 hover:text-gray-300 transition-colors"
                          >
                            <Copy className="w-3 h-3" /> Copy
                          </button>
                        </div>
                        <div className="p-4 text-sm prose prose-invert prose-emerald max-w-none prose-p:leading-relaxed">
                          <ReactMarkdown>{greenReport}</ReactMarkdown>
                        </div>
                      </div>
                    </div>
                  </motion.section>
                )
              }
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* Slide-out EcoBot Sidebar */}
      <AnimatePresence>
        {
          chatOpen && (
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-full w-80 bg-gray-900 border-l border-gray-800 flex flex-col z-50 shadow-2xl"
            >
              <div className="flex justify-between items-center p-4 border-b border-gray-800 bg-gray-950">
                <div>
                  <h3 className="font-bold flex items-center gap-2 text-emerald-400">
                    <Bot className="w-5 h-5" /> EcoBot
                  </h3>
                  <span className="text-[10px] text-gray-500 font-mono flex items-center gap-1 mt-0.5">
                    <Zap className="w-2.5 h-2.5" /> Powered by Gemini
                  </span>
                </div>
                <button onClick={() => setChatOpen(false)} className="text-gray-500 hover:text-white transition-colors">
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                {chatMessages.map((msg, i) => (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    key={i}
                    className={`max-w-[85%] rounded-xl p-3 text-sm ${msg.role === 'bot' ? 'bg-gray-800 text-gray-200 self-start mr-auto relative border border-gray-700/50' : 'bg-emerald-500/10 text-emerald-100 self-end ml-auto border border-emerald-500/20'}`}
                  >
                    {msg.role === 'bot' ? (
                      <div className="prose prose-invert prose-sm prose-emerald max-w-none prose-p:leading-relaxed prose-p:my-1">
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>
                    ) : (
                      msg.content
                    )}
                  </motion.div>
                ))}

                {/* Typing Indicator */}
                {isTyping && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    className="max-w-[85%] rounded-xl p-3 text-sm bg-gray-800 text-gray-400 self-start mr-auto border border-gray-700/50 flex items-center gap-2"
                  >
                    <span className="flex gap-1">
                      <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </span>
                    EcoBot is thinking…
                  </motion.div>
                )}

                {/* Fallback indicator */}
                {isFallback && !isTyping && (
                  <div className="flex items-center gap-1.5 text-[10px] text-yellow-500/70 px-2">
                    <AlertCircle className="w-3 h-3" />
                    Using offline responses — Gemini unavailable
                  </div>
                )}

                <div ref={chatEndRef} />
              </div>

              <div className="p-4 bg-gray-950 border-t border-gray-800">
                <div className="relative">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={e => setChatInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && sendChatMessage()}
                    placeholder="Ask about your code..."
                    className="w-full bg-gray-900 border border-gray-800 rounded-lg pl-4 pr-10 py-3 text-sm focus:outline-none focus:border-emerald-500/50 transition-colors"
                  />
                  <button
                    onClick={sendChatMessage}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-emerald-400 transition-colors"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.aside >
          )
        }
      </AnimatePresence>
    </div>
  );
}
