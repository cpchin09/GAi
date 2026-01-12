
import React from 'react';

interface SourceBadgeProps {
  title: string;
  url: string;
}

const SourceBadge: React.FC<SourceBadgeProps> = ({ title, url }) => {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-indigo-900/40 text-indigo-200 border border-indigo-500/30 hover:bg-indigo-800/60 transition-colors mr-2 mb-2"
    >
      <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
        <path d="M11 3a1 1 0 100 2h2.586l-6.293 6.293a1 1 0 101.414 1.414L15 6.414V9a1 1 0 102 0V4a1 1 0 00-1-1h-5z" />
        <path d="M5 5a2 2 0 00-2 2v8a2 2 0 002 2h8a2 2 0 002-2v-3a1 1 0 10-2 0v3H5V7h3a1 1 0 000-2H5z" />
      </svg>
      {title.length > 25 ? title.substring(0, 22) + '...' : title}
    </a>
  );
};

export default SourceBadge;
