import type { ReactNode, HTMLAttributes } from "react";

type Layer = 1 | 2 | 3;

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  layer?: Layer;
  children: ReactNode;
}

export function GlassCard({ layer = 1, className = "", children, ...rest }: GlassCardProps) {
  return (
    <div className={`zp-glass-${layer} ${className}`} {...rest}>
      {children}
    </div>
  );
}
