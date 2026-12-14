import React from 'react';
import { Download } from 'lucide-react';

interface HeaderProps {
  onOpenExport: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenExport }) => {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element wordmark */}
        <a
          href="#top"
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 focus-visible:outline-offset-4 rounded-sm"
        >
          Meridian Climate Lab
        </a>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          <a
            href="#simulator"
            className="hover:text-slate-900 hover:underline underline-offset-4 decoration-slate-400 transition-colors whitespace-nowrap shrink-0 py-2"
          >
            Simulator
          </a>
          <a
            href="#atlas"
            className="hover:text-slate-900 hover:underline underline-offset-4 decoration-slate-400 transition-colors whitespace-nowrap shrink-0 py-2"
          >
            Regional Atlas
          </a>
          <a
            href="#solutions"
            className="hover:text-slate-900 hover:underline underline-offset-4 decoration-slate-400 transition-colors whitespace-nowrap shrink-0 py-2"
          >
            Solutions Ledger
          </a>
          <a
            href="#methodology"
            className="hover:text-slate-900 hover:underline underline-offset-4 decoration-slate-400 transition-colors whitespace-nowrap shrink-0 py-2"
          >
            Methodology
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenExport}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-slate-900 hover:bg-sky-700 rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-600 focus-visible:outline-offset-2"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Export Brief</span>
          </button>
        </div>
      </div>
    </header>
  );
};
