"use client";

import React from 'react';
import { motion, Variants } from 'framer-motion';
import { Leaf, Activity, Cpu, Zap, ArrowRight, Code2 } from 'lucide-react';
import Link from 'next/link';

export default function LandingPage() {
    const containerVariants: Variants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: { staggerChildren: 0.2, delayChildren: 0.3 }
        }
    };

    const childVariants: Variants = {
        hidden: { opacity: 0, y: 30 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { type: "spring", stiffness: 100, damping: 20 }
        }
    };

    return (
        <div className="flex-1 flex flex-col relative overflow-hidden bg-[#030712]">

            {/* Background Decorative Elements */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-full overflow-hidden pointer-events-none z-0">
                <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full bg-emerald-500/10 blur-[120px]" />
                <div className="absolute top-[40%] right-[-10%] w-[600px] h-[600px] rounded-full bg-blue-500/10 blur-[150px]" />
            </div>

            <main className="flex-1 flex items-center justify-center px-6 relative z-10 my-24 lg:my-0">
                <motion.div
                    className="max-w-5xl mx-auto text-center"
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                >
                    <motion.div variants={childVariants} className="inline-flex items-center gap-2 px-3 py-1 mb-8 rounded-full bg-gray-900 border border-gray-800 text-sm font-medium text-gray-300">
                        <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                        V2 Now Available for AMD Slingshot Challenge
                    </motion.div>

                    <motion.h1 variants={childVariants} className="text-5xl md:text-7xl font-extrabold tracking-tight mb-8 leading-tight">
                        Stop Starving Your <br className="hidden md:block" />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-emerald-500 to-blue-500">
                            GPUs.
                        </span>
                    </motion.h1>

                    <motion.p variants={childVariants} className="text-xl md:text-2xl text-gray-400 mb-12 max-w-3xl mx-auto leading-relaxed">
                        The hardware-aware AI optimizer that fixes CPU bottlenecks in your Python and C++ ML pipelines, reducing cloud costs and shrinking your carbon footprint.
                    </motion.p>

                    <motion.div variants={childVariants} className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <Link
                            href="/dashboard"
                            className="flex items-center justify-center gap-2 w-full sm:w-auto px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-gray-950 rounded-xl font-bold text-lg transition-all shadow-[0_0_20px_rgba(52,211,153,0.4)] hover:shadow-[0_0_30px_rgba(52,211,153,0.6)] hover:-translate-y-1"
                        >
                            Start Optimizing <ArrowRight className="w-5 h-5" />
                        </Link>
                        <Link
                            href="/about"
                            className="flex items-center justify-center gap-2 w-full sm:w-auto px-8 py-4 bg-gray-900 hover:bg-gray-800 border border-gray-700 hover:border-gray-600 rounded-xl font-bold text-lg text-white transition-all"
                        >
                            Learn the Math
                        </Link>
                    </motion.div>
                </motion.div>
            </main>

            {/* Feature Cards Below Fold */}
            <section className="relative z-10 py-24 bg-gray-950 border-t border-gray-900">
                <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-8">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.1 }}
                        className="bg-gray-900 border border-gray-800 rounded-2xl p-8 hover:border-emerald-500/30 transition-colors group"
                    >
                        <div className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                            <Cpu className="w-6 h-6 text-emerald-400" />
                        </div>
                        <h3 className="text-xl font-bold mb-3 text-gray-100">Zen 4 Architecture</h3>
                        <p className="text-gray-400 leading-relaxed text-sm">
                            Our templates actively target specific L1/L2 cache sizes and compute pipelines for AMD hardware to prevent memory stalls.
                        </p>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.2 }}
                        className="bg-gray-900 border border-gray-800 rounded-2xl p-8 hover:border-blue-500/30 transition-colors group"
                    >
                        <div className="w-12 h-12 bg-blue-500/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                            <Code2 className="w-6 h-6 text-blue-400" />
                        </div>
                        <h3 className="text-xl font-bold mb-3 text-gray-100">Multi-Language Code</h3>
                        <p className="text-gray-400 leading-relaxed text-sm">
                            Whether your bottleneck is C++ preprocessing loops or naive Python DataLoaders suffering from GIL lock, we classify and fix it.
                        </p>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.3 }}
                        className="bg-gray-900 border border-gray-800 rounded-2xl p-8 hover:border-purple-500/30 transition-colors group"
                    >
                        <div className="w-12 h-12 bg-purple-500/10 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                            <Leaf className="w-6 h-6 text-purple-400" />
                        </div>
                        <h3 className="text-xl font-bold mb-3 text-gray-100">Measurable ESG Impact</h3>
                        <p className="text-gray-400 leading-relaxed text-sm">
                            Generate real carbon offset metrics mapped to hardware TDP and regional grid intensities for your company's ESG reports.
                        </p>
                    </motion.div>
                </div>
            </section>

        </div>
    );
}
