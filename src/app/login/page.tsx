"use client";

import React, { useState } from 'react';
import { Leaf, Mail, Lock, LogIn, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const handleMockLogin = (e: React.FormEvent) => {
        e.preventDefault();
        // In a real app, handle auth. Here we just redirect to dashboard.
        window.location.href = '/dashboard';
    };

    return (
        <div className="flex-1 bg-[#030712] flex items-center justify-center p-6 relative">

            {/* Decorative Blur */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-emerald-500/10 rounded-full blur-[100px] pointer-events-none" />

            <div className="w-full max-w-md bg-gray-900 border border-gray-800 rounded-2xl p-8 shadow-2xl relative z-10">

                <div className="text-center mb-8">
                    <Link href="/" className="inline-flex items-center justify-center p-3 bg-gray-950 rounded-xl border border-gray-800 mb-6 group hover:border-emerald-500/50 transition-colors">
                        <Leaf className="w-8 h-8 text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.8)] group-hover:scale-110 transition-transform" />
                    </Link>
                    <h1 className="text-2xl font-bold text-white mb-2">Welcome Back</h1>
                    <p className="text-gray-400 text-sm">Sign in to sync your ESG records.</p>
                </div>

                <form onSubmit={handleMockLogin} className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Email Address</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                            <input
                                type="email"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                required
                                className="w-full bg-gray-950 border border-gray-800 rounded-lg py-3 pl-10 pr-4 text-white focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all"
                                placeholder="developer@company.com"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="flex justify-between items-center">
                            <label className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Password</label>
                            <a href="#" className="text-xs text-emerald-400 hover:text-emerald-300">Forgot?</a>
                        </div>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                            <input
                                type="password"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                required
                                className="w-full bg-gray-950 border border-gray-800 rounded-lg py-3 pl-10 pr-4 text-white focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all"
                                placeholder="••••••••"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="w-full bg-emerald-500 hover:bg-emerald-400 text-gray-950 font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-all shadow-[0_0_15px_rgba(52,211,153,0.2)] hover:shadow-[0_0_20px_rgba(52,211,153,0.4)]"
                    >
                        <LogIn className="w-5 h-5" />
                        Sign In to Dashboard
                    </button>
                </form>

                <div className="mt-8 text-center text-sm text-gray-500">
                    Don&apos;t have an account? <a href="#" className="text-emerald-400 hover:underline">Request access <ArrowRight className="inline w-3 h-3" /></a>
                </div>
            </div>
        </div>
    );
}
