import React from "react";
import { cn } from "@/lib/utils";

interface SpotifyLogoProps extends React.SVGProps<SVGSVGElement> {
  className?: string;
}

export default function SpotifyLogo({ className, ...props }: SpotifyLogoProps) {
  return (
    <svg
      className={cn("text-primary", className)}
      fill="currentColor"
      viewBox="0 0 24 24"
      {...props}
    >
      <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.6 0 12 0zm5.5 17.3c-.2.3-.6.4-1 .2-2.8-1.7-6.3-2.1-10.5-1.1-.4.1-.8-.2-.9-.5-.1-.4.2-.8.5-.9 4.5-1 8.4-.6 11.6 1.3.4.3.5.7.3 1zm1.5-3.3c-.3.4-.8.5-1.2.3-3.2-2-8.1-2.6-11.9-1.4-.5.2-1.1-.1-1.2-.6-.2-.5.1-1.1.6-1.2 4.4-1.3 9.8-.7 13.5 1.6.5.3.6.9.2 1.3zm.1-3.4c-3.8-2.3-10.1-2.5-13.8-1.4-.6.2-1.2-.1-1.4-.7-.2-.6.1-1.2.7-1.4 4.2-1.3 11.1-1 15.5 1.6.7.4.9 1.3.5 1.9-.4.6-1.3.8-1.9.4z" />
    </svg>
  );
}
