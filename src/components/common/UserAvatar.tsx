"use client";

import React, { useState } from "react";

interface UserAvatarProps {
  src?: string | null;
  name?: string;
  className?: string;
  fallbackClassName?: string;
  sizeClass?: string;
}

/**
 * Safe User Avatar component that never renders an empty string `src=""`,
 * preventing browser re-fetch console warnings and visual glitches.
 */
export function UserAvatar({
  src,
  name = "User",
  className = "w-full h-full object-cover",
  fallbackClassName = "w-full h-full flex items-center justify-center bg-blue-700 text-white font-black uppercase select-none",
  sizeClass = "",
}: UserAvatarProps) {
  const [hasError, setHasError] = useState(false);

  const cleanSrc = typeof src === "string" ? src.trim() : null;
  const initial = (name || "U").trim().charAt(0).toUpperCase() || "U";

  if (!cleanSrc || cleanSrc === "" || hasError) {
    return (
      <div className={`${sizeClass} ${fallbackClassName}`} title={name}>
        <span>{initial}</span>
      </div>
    );
  }

  return (
    <img
      src={cleanSrc}
      alt={name}
      onError={() => setHasError(true)}
      className={`${sizeClass} ${className}`}
    />
  );
}

export default UserAvatar;
