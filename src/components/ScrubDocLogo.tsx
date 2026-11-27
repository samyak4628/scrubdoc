import React from 'react';

interface ScrubDocLogoProps {
  className?: string;
  size?: 'sm' | 'md';
}

export const ScrubDocLogo: React.FC<ScrubDocLogoProps> = ({ className = '', size = 'md' }) => {
  const iconSize = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
  const textSize = size === 'sm' ? 'text-[17px]' : 'text-[20px]';

  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none ${className}`}>
      {/* Document-and-sparkle mark matching ScrubDoc brand palette */}
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={iconSize}
        aria-hidden="true"
      >
        {/* Teal document body with folded top-right corner */}
        <path
          d="M6 5.5C6 4.11929 7.11929 3 8.5 3H21.2L29 10.8V30.5C29 31.8807 27.8807 33 26.5 33H8.5C7.11929 33 6 31.8807 6 30.5V5.5Z"
          fill="#0D6E82"
        />
        {/* Soft teal folded corner */}
        <path
          d="M21.2 3L29 10.8H22.7C21.8716 10.8 21.2 10.1284 21.2 9.3V3Z"
          fill="#B2DFE7"
        />
        {/* Three crisp white document lines */}
        <rect x="10.5" y="12.5" width="9" height="2.4" rx="1.2" fill="#FFFFFF" />
        <rect x="10.5" y="17.8" width="13.5" height="2.4" rx="1.2" fill="#FFFFFF" />
        <rect x="10.5" y="23.1" width="9.5" height="2.4" rx="1.2" fill="#FFFFFF" />
        {/* Four-point amber sparkle with clean white halo */}
        <path
          d="M27.5 19.2L29.1 24.4L34.3 26L29.1 27.6L27.5 32.8L25.9 27.6L20.7 26L25.9 24.4L27.5 19.2Z"
          fill="#F5B749"
          stroke="#FFFFFF"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>

      {/* Two-tone ScrubDoc wordmark */}
      <span className={`font-display tracking-tight leading-none ${textSize}`}>
        <span className="font-bold text-[#0E272E]">Scrub</span>
        <span className="font-normal text-[#0D6E82]">Doc</span>
      </span>
    </span>
  );
};
