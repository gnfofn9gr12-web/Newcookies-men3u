import React from 'react';

export const CornerFiligree: React.FC<{
  position: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
}> = ({ position }) => {
  const transforms: Record<typeof position, string> = {
    'top-right': 'top-2 right-2 scale-x-100 scale-y-100',
    'top-left': 'top-2 left-2 -scale-x-100 scale-y-100',
    'bottom-right': 'bottom-2 right-2 scale-x-100 -scale-y-100',
    'bottom-left': 'bottom-2 left-2 -scale-x-100 -scale-y-100',
  };

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 80 80"
      className={`print-poster-filigree pointer-events-none absolute w-14 h-14 sm:w-16 sm:h-16 text-[#c89d3c] ${transforms[position]}`}
      fill="none"
    >
      <path
        d="M6 6 H38 C28 6 24 14 30 20 C35 25 43 20 39 14 C36 10 30 12 31 16"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M6 6 V38 C6 28 14 24 20 30 C25 35 20 43 14 39 C10 36 12 30 16 31"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M12 12 C22 12 24 22 18 26 C13 29 10 22 14 19"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx="10" cy="10" r="2.2" fill="currentColor" />
    </svg>
  );
};

export const SectionBanner: React.FC<{
  title: string;
  onClick?: () => void;
}> = ({ title, onClick }) => {
  const bannerBody = (
    <>
      <div className="h-[1px] flex-1 bg-gradient-to-l from-[#c89d3c] to-transparent opacity-80" />
      <div className="print-poster-banner-pill relative mx-2 px-6 py-1 rounded-full border border-[#c89d3c] bg-gradient-to-b from-[#45193b] via-[#34112c] to-[#230a1e] shadow-[inset_0_1px_0_rgba(246,223,143,0.3),0_2px_8px_rgba(0,0,0,0.45)]">
        <span className="print-poster-banner-text block text-sm sm:text-[15px] font-bold text-[#f4dc8a] tracking-wide whitespace-nowrap">
          {title}
        </span>
      </div>
      <div className="h-[1px] flex-1 bg-gradient-to-r from-[#c89d3c] to-transparent opacity-80" />
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        title={`تعديل عنوان قسم "${title}"`}
        className="print-poster-banner w-full relative flex items-center justify-center my-1.5 px-2 rounded-md hover:bg-[#d4af37]/10 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f6df8f]"
      >
        {bannerBody}
      </button>
    );
  }

  return (
    <div className="print-poster-banner relative flex items-center justify-center my-1.5 px-2">
      {bannerBody}
    </div>
  );
};

export const DiamondDivider: React.FC = () => {
  return (
    <div className="print-poster-divider flex items-center justify-center gap-2 my-2.5 px-3" aria-hidden="true">
      <div className="h-[1px] flex-1 bg-gradient-to-l from-[#c89d3c]/85 to-transparent" />
      <div className="print-poster-divider-diamond w-2 h-2 rotate-45 bg-[#f4dc8a] border border-[#9e7b2b]" />
      <div className="h-[1px] flex-1 bg-gradient-to-r from-[#c89d3c]/85 to-transparent" />
    </div>
  );
};
