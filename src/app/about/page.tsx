import React from 'react';
import { Leaf, Cpu, Globe, HeartPulse } from 'lucide-react';

export default function AboutPage() {
    return (
        <div className="flex-1 bg-[#030712] py-16 px-6 relative">
            <div className="max-w-4xl mx-auto space-y-16">

                {/* Header */}
                <div className="text-center space-y-4">
                    <div className="inline-flex items-center justify-center p-3 bg-emerald-500/10 rounded-2xl mb-4">
                        <Leaf className="w-8 h-8 text-emerald-400" />
                    </div>
                    <h1 className="text-4xl md:text-5xl font-extrabold text-white">The Ecoflow Mission</h1>
                    <p className="text-xl text-gray-400 max-w-2xl mx-auto">
                        Tackling the unseen energy crisis of modern AI development: GPU Starvation.
                    </p>
                </div>

                {/* The Problem */}
                <section className="bg-gray-900 border border-gray-800 rounded-2xl p-8 md:p-12 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-orange-500/5 rounded-full blur-[80px]" />
                    <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                        <HeartPulse className="w-6 h-6 text-orange-400" />
                        The Hardware Bottleneck
                    </h2>
                    <div className="space-y-4 text-gray-300 leading-relaxed">
                        <p>
                            Modern Machine Learning workflows are built around incredibly powerful GPUs. However, these GPUs do not feed themselves. Data must first be preprocessed, augmented, and batched by the Host CPU.
                        </p>
                        <p>
                            In Python frameworks like PyTorch and TensorFlow, the Global Interpreter Lock (GIL) and naive loops over complex objects cause extreme performance degradation. In custom C++ pipelines, failing to utilize L1/L2 Cache Tiling means the CPU spends most of its time waiting for RAM (cache thrashing).
                        </p>
                        <div className="p-4 bg-gray-950 border border-gray-800 rounded-xl my-6">
                            <strong className="text-orange-400">The Result:</strong> The GPU spins at 0% utilization waiting for data, while the entire server node draws hundreds of watts of power. Compute time is wasted, and carbon is burned for nothing.
                        </div>
                    </div>
                </section>

                {/* The Solution */}
                <section className="bg-gray-900 border border-gray-800 rounded-2xl p-8 md:p-12 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-blue-500/5 rounded-full blur-[80px]" />
                    <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                        <Cpu className="w-6 h-6 text-blue-400" />
                        The Ai Code Doctor
                    </h2>
                    <div className="space-y-4 text-gray-300 leading-relaxed">
                        <p>
                            Ecoflow uses Microsoft&apos;s UniXcoder (a multi-language AST-aware transformer network) fine-tuned on hardware metrics to become a "Code Doctor".
                        </p>
                        <ul className="list-disc pl-5 space-y-2 mt-4 text-gray-400">
                            <li>It analyzes your raw C++ or Python code.</li>
                            <li>It classifies the specific hardware bottleneck (e.g. L2 Cache Thrashing vs Interpreter Overhead).</li>
                            <li>It generates a perfectly swapped AST template optimizing the code for AMD Zen 4 architecture.</li>
                        </ul>
                    </div>
                </section>

                {/* Environmental Impact */}
                <section className="bg-gradient-to-br from-emerald-900/20 to-gray-900 border border-emerald-500/20 rounded-2xl p-8 md:p-12 relative overflow-hidden">
                    <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                        <Globe className="w-6 h-6 text-emerald-400" />
                        Measurable Green IT
                    </h2>
                    <div className="space-y-4 text-gray-300 leading-relaxed">
                        <p>
                            We believe optimizing code is the most direct path to Sustainable AI. Our built-in Green Calculator maps the execution time delta against absolute CPU TDP (Watts) and regional carbon intensities (kg CO₂ / kWh).
                        </p>
                        <p>
                            By fixing these bottlenecks, developers not only save thousands of dollars on AWS/Azure compute bills but actively generate ESG compliance reports showing quantifiable carbon offset.
                        </p>
                    </div>
                </section>

            </div>
        </div>
    );
}
