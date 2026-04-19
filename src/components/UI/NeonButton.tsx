import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface NeonButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  className?: string;
}

export const NeonButton: React.FC<NeonButtonProps> = ({ children, className, ...props }) => {
  return (
    <button
      className={cn(
        'spider-btn comic-ink-press group relative overflow-hidden px-8 py-3 transition-all stepped-transition active:scale-95 text-3xl neon-pink-glow comic-border-tear',
        className
      )}
      {...props}
    >
      <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_20%,rgba(255,255,255,0.3),transparent_28%),radial-gradient(circle_at_82%_72%,rgba(0,255,255,0.2),transparent_24%)] opacity-70" />
      <span className="pointer-events-none absolute inset-0 halftone-bg-light opacity-20 mix-blend-screen" />
      <span 
        className="spider-btn-inner glitch-text relative block font-black italic tracking-[0.25em] uppercase" 
        data-text={typeof children === 'string' ? children : 'ENTER'}
      >
        {children}
      </span>
    </button>
  );
};
