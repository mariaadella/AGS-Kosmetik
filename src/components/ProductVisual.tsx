import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Product, SvgVisualVariant } from '../types/ecommerce';

interface ProductVisualProps {
  product: Product;
  className?: string;
}

function ArchitecturalPackshot({ variant }: { variant: SvgVisualVariant }) {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#F4F0E9] via-[#EDE7DD] to-[#E2D9CC]">
      {/* Subtle architectural light beam */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 right-0 h-56 w-56 rounded-full bg-white/45 blur-2xl"
      />
      {/* Stone plinth base */}
      <div
        aria-hidden="true"
        className="absolute bottom-0 inset-x-0 h-[24%] border-t border-[#D8CFC2] bg-gradient-to-b from-[#E5DDD0] to-[#D8CEC0]"
      />

      {variant === 'sunscreen' && (
        <svg viewBox="0 0 240 200" className="relative z-10 h-4/5 w-4/5 drop-shadow-md" aria-hidden="true">
          {/* Sleek tall sunscreen fluid tube */}
          <rect x="86" y="42" width="68" height="114" rx="14" fill="#FAF8F4" stroke="#D5CCC0" strokeWidth="1.5" />
          <rect x="102" y="22" width="36" height="22" rx="4" fill="#C9B9A6" />
          <rect x="108" y="16" width="24" height="8" rx="2" fill="#A6947E" />
          {/* Minimalist label block */}
          <line x1="98" y1="74" x2="142" y2="74" stroke="#C81E73" strokeWidth="2" />
          <rect x="98" y="84" width="44" height="4" rx="2" fill="#3B352F" opacity="0.75" />
          <rect x="104" y="94" width="32" height="3" rx="1.5" fill="#8C8277" opacity="0.6" />
          <circle cx="120" cy="126" r="11" fill="none" stroke="#9A7B4F" strokeWidth="1.2" />
          <text x="120" y="129" textAnchor="middle" fontSize="7" fill="#C81E73" fontFamily="monospace">
            50+
          </text>
        </svg>
      )}

      {variant === 'micellar' && (
        <svg viewBox="0 0 240 200" className="relative z-10 h-4/5 w-4/5 drop-shadow-md" aria-hidden="true">
          {/* Cylindrical clear-frosted micellar bottle */}
          <rect x="84" y="44" width="72" height="112" rx="12" fill="#F6F3ED" stroke="#CCC2B4" strokeWidth="1.5" />
          <rect x="88" y="64" width="64" height="84" rx="6" fill="#EBE5DA" opacity="0.65" />
          {/* Cap */}
          <rect x="104" y="20" width="32" height="24" rx="4" fill="#3A342E" />
          <rect x="100" y="38" width="40" height="6" rx="2" fill="#9A7B4F" />
          {/* Subtle minimalist botanical arc */}
          <path d="M104 108 Q120 88 136 108" fill="none" stroke="#C81E73" strokeWidth="1.4" />
          <rect x="98" y="118" width="44" height="3" rx="1.5" fill="#3A342E" opacity="0.7" />
          <rect x="106" y="126" width="28" height="2.5" rx="1.2" fill="#8C8277" opacity="0.6" />
        </svg>
      )}

      {variant === 'powder' && (
        <svg viewBox="0 0 240 200" className="relative z-10 h-4/5 w-4/5 drop-shadow-md" aria-hidden="true">
          {/* Luxury round loose powder jar */}
          <ellipse cx="120" cy="136" rx="58" ry="18" fill="#E9E1D6" stroke="#CBBFA9" strokeWidth="1.5" />
          <rect x="62" y="96" width="116" height="40" fill="#F6F1EA" stroke="#CBBFA9" strokeWidth="1.5" />
          <ellipse cx="120" cy="96" rx="58" ry="18" fill="#FAF7F2" stroke="#CBBFA9" strokeWidth="1.5" />
          {/* Matte plum-bronze lid resting slightly angled */}
          <rect x="64" y="72" width="112" height="22" rx="8" fill="#C81E73" />
          <ellipse cx="120" cy="72" rx="56" ry="14" fill="#8E4E59" stroke="#C9B08A" strokeWidth="1.2" />
          {/* Soft velvet puff beside jar */}
          <ellipse cx="164" cy="144" rx="24" ry="10" fill="#FBF8F3" stroke="#D8CFC2" strokeWidth="1.2" />
        </svg>
      )}

      {variant === 'toner' && (
        <svg viewBox="0 0 240 200" className="relative z-10 h-4/5 w-4/5 drop-shadow-md" aria-hidden="true">
          {/* Frosted rose glass essence bottle */}
          <rect x="88" y="48" width="64" height="108" rx="18" fill="#F3E7E7" stroke="#D6C2C4" strokeWidth="1.5" />
          <rect x="92" y="68" width="56" height="80" rx="12" fill="#EAD7D9" opacity="0.7" />
          {/* Brushed gold neck and cap */}
          <rect x="108" y="34" width="24" height="14" fill="#C2A87E" />
          <rect x="104" y="18" width="32" height="18" rx="5" fill="#FBF9F6" stroke="#D5CCC0" strokeWidth="1.2" />
          {/* Label */}
          <rect x="98" y="84" width="44" height="42" rx="3" fill="#FAF8F5" stroke="#DFD6CB" strokeWidth="1" />
          <line x1="106" y1="98" x2="134" y2="98" stroke="#C81E73" strokeWidth="1.5" />
          <rect x="106" y="106" width="28" height="3" rx="1.5" fill="#3B352F" opacity="0.7" />
          <rect x="110" y="114" width="20" height="2.5" rx="1.2" fill="#8C8277" opacity="0.6" />
        </svg>
      )}
    </div>
  );
}

export function ProductVisual({ product, className = '' }: ProductVisualProps) {
  const [hasError, setHasError] = useState(false);

  if (product.image && !hasError) {
    return (
      <div className={`relative overflow-hidden bg-[#F2EEE8] ${className}`}>
        <img
          src={product.image}
          alt={product.name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setHasError(true)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  if (product.svgVisual) {
    return (
      <div className={`relative overflow-hidden bg-[#F2EEE8] ${className}`}>
        <ArchitecturalPackshot variant={product.svgVisual} />
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#F4F0E9] to-[#E6DFD3] p-6 text-center ${className}`}
    >
      <Sparkles className="h-6 w-6 text-[#C81E73]/60" aria-hidden="true" />
      <span className="font-editorial text-lg font-semibold text-[#3B352F]">{product.name}</span>
      <span className="text-xs text-[#6B635B]">{product.brand}</span>
    </div>
  );
}
