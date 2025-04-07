import * as React from "react";
import { cn } from "@/lib/utils";

export interface SpotifyButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
}

const SpotifyButton = React.forwardRef<HTMLButtonElement, SpotifyButtonProps>(
  ({ className, asChild = false, ...props }, ref) => {
    return (
      <button
        className={cn(
          "bg-primary text-white font-semibold py-2 px-4 rounded-full flex items-center transition-all duration-200 hover:bg-[#1ED760] hover:scale-[1.02]",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);

SpotifyButton.displayName = "SpotifyButton";

export { SpotifyButton };
