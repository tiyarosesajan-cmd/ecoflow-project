"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Leaf, Activity, Info, LogIn, LayoutDashboard } from 'lucide-react';
import { motion } from 'framer-motion';

export default function NavigationBar() {
    const pathname = usePathname();

    const links = [
        { href: '/', label: 'Home', icon: Activity },
        { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/about', label: 'About', icon: Info },
    ];

    return (
        <nav className="sticky top-0 z-50 w-full bg-gray-950/80 backdrop-blur-md border-b border-gray-800">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-16">

                    {/* Logo */}
                    <Link href="/" className="flex items-center gap-2 group">
                        <Leaf className="w-6 h-6 text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.8)] group-hover:scale-110 transition-transform" />
                        <span className="text-xl font-bold tracking-tight text-white">
                            Eco<span className="text-emerald-400">flow</span>
                        </span>
                    </Link>

                    {/* Links */}
                    <div className="hidden md:flex items-center space-x-1">
                        {links.map((link) => {
                            const isActive = pathname === link.href;
                            const Icon = link.icon;
                            return (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    className={`relative px-4 py-2 text-sm font-medium rounded-lg transition-colors flex items-center gap-2
                    ${isActive ? 'text-emerald-400' : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/50'}`}
                                >
                                    <Icon className="w-4 h-4" />
                                    {link.label}
                                    {isActive && (
                                        <motion.div
                                            layoutId="navbar-indicator"
                                            className="absolute inset-0 border border-emerald-500/30 bg-emerald-500/10 rounded-lg -z-10"
                                            initial={false}
                                            transition={{ type: "spring", stiffness: 300, damping: 30 }}
                                        />
                                    )}
                                </Link>
                            );
                        })}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-4">
                        <Link
                            href="/login"
                            className="flex items-center gap-2 text-sm font-medium text-gray-300 hover:text-white transition-colors px-3 py-2 rounded-lg hover:bg-gray-800"
                        >
                            <LogIn className="w-4 h-4" />
                            Sign In
                        </Link>
                        <Link
                            href="/dashboard"
                            className="bg-emerald-500 hover:bg-emerald-400 text-gray-950 px-4 py-2 rounded-lg text-sm font-bold transition-all neon-pulse shadow-[0_0_15px_rgba(52,211,153,0.3)]"
                        >
                            Get Started
                        </Link>
                    </div>

                </div>
            </div>
        </nav>
    );
}
