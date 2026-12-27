import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/cn";

type AppPictureProps = {
  // A picture in public/home, with one file for each theme.
  name: string;
  width: number;
  height: number;
  alt: string;
  className?: string;
};

export function AppPicture({
  name,
  alt,
  className,
  ...props
}: AppPictureProps) {
  const { theme } = useTheme();

  return (
    <img
      src={`/home/${name}-${theme}.webp`}
      alt={alt}
      loading="lazy"
      className={cn(
        "h-auto w-full rounded-2xl border border-border bg-card",
        className,
      )}
      {...props}
    />
  );
}
