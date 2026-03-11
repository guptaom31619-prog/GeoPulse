'use client';

import { PanelLeftClose, PanelLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

export function Sidebar({ isOpen, onToggle, children }: SidebarProps) {
  return (
    <aside
      className={cn(
        'fixed top-14 left-0 bottom-0 z-30',
        'bg-gray-900/80 backdrop-blur-md',
        'border-r border-cyan-500/15',
        'shadow-[1px_0_20px_rgba(6,182,212,0.06)]',
        'transition-all duration-300 ease-in-out',
        'flex flex-col',
        isOpen ? 'w-80' : 'w-0',
      )}
    >
      <div
        className={cn(
          'flex-1 overflow-hidden',
          isOpen ? 'opacity-100 delay-100' : 'opacity-0',
          'transition-opacity duration-200',
        )}
      >
        {children}
      </div>

      <button
        onClick={onToggle}
        className={cn(
          'absolute top-3 -right-9 z-40',
          'p-1.5 rounded-r-md',
          'bg-gray-900/80 backdrop-blur-sm',
          'border border-l-0 border-cyan-500/15',
          'text-gray-500 hover:text-cyan-400 transition-colors',
          'shadow-[2px_0_10px_rgba(6,182,212,0.06)]',
        )}
        aria-label={isOpen ? 'Collapse sidebar' : 'Expand sidebar'}
      >
        {isOpen ? <PanelLeftClose size={16} /> : <PanelLeft size={16} />}
      </button>
    </aside>
  );
}
