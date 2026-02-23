

export const CoinIcon = ({ className = "", size = 16 }: { className?: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <circle cx="12" cy="12" r="11" fill="url(#goldGradient)" stroke="#EAB308" strokeWidth="1"/>
    <circle cx="12" cy="12" r="7" fill="transparent" stroke="#CA8A04" strokeWidth="1.5" strokeDasharray="2 2"/>
    <path d="M11 8.5C11 8.5 12 7.5 13.5 8.5C15 9.5 15 11.5 13.5 12.5C12 13.5 10 14.5 10 16.5C10 18.5 12.5 18 13.5 17.5" stroke="#CA8A04" strokeWidth="2" strokeLinecap="round"/>
    <path d="M12.5 7V19" stroke="#CA8A04" strokeWidth="2" strokeLinecap="round"/>
    <defs>
      <linearGradient id="goldGradient" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FEF08A" />
        <stop offset="0.5" stopColor="#EAB308" />
        <stop offset="1" stopColor="#A16207" />
      </linearGradient>
    </defs>
  </svg>
);
