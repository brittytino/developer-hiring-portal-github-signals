"use client";

import { useState } from "react";

interface CompanyLogoProps {
  src: string;
  alt: string;
  className?: string;
  fallbackName: string;
}

export function CompanyLogo({ src, alt, className, fallbackName }: CompanyLogoProps) {
  const [imgSrc, setImgSrc] = useState(src);

  return (
    <img
      src={imgSrc}
      alt={alt}
      className={className}
      onError={() => {
        setImgSrc(`https://ui-avatars.com/api/?name=${encodeURIComponent(fallbackName)}&background=random`);
      }}
    />
  );
}
