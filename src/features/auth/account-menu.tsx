import { signOut } from "firebase/auth";
import { CreditCard, FileUp, LogOut, Tags } from "lucide-react";
import { useState } from "react";
import { Menu } from "@/components/ui/menu";
import { useUser } from "@/hooks/use-auth";
import { useUserData } from "@/hooks/use-user-data";
import { cn } from "@/lib/cn";
import { auth } from "@/lib/firebase";

export function AccountMenu() {
  const { email } = useUser();
  const { name } = useUserData().profile;

  return (
    <Menu
      label={`Account: ${name}`}
      trigger={<Avatar name={name} className="size-8 text-sm" />}
      header={
        <div className="flex w-72 items-center gap-3 bg-linear-to-br from-hero to-hero-end p-4 text-hero-foreground">
          <Avatar
            name={name}
            className="size-12 text-base ring-2 ring-hero-foreground/30"
          />
          <div className="min-w-0">
            <p className="wrap-anywhere font-semibold">{name}</p>
            <p className="wrap-anywhere text-xs text-hero-muted">{email}</p>
          </div>
        </div>
      }
      groups={[
        [
          { label: "My Categories", icon: Tags, to: "/settings/categories" },
          {
            label: "My Payment Methods",
            icon: CreditCard,
            to: "/settings/payment-methods",
          },
          {
            label: "Add from a File",
            icon: FileUp,
            to: "/settings/import",
          },
        ],
        [{ label: "Log Out", icon: LogOut, onSelect: () => signOut(auth) }],
      ]}
    />
  );
}

type AvatarProps = { name: string; className: string };

// The Google photo, or the first letter of the name without one.
function Avatar({ name, className }: AvatarProps) {
  const { photoURL } = useUser();
  const [hasFailed, setHasFailed] = useState(false);
  const [initial] = name.toUpperCase();

  if (photoURL && !hasFailed)
    return (
      <img
        src={photoURL}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setHasFailed(true)}
        className={cn("shrink-0 rounded-full object-cover", className)}
      />
    );
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-primary font-bold text-on-primary",
        className,
      )}
    >
      {initial}
    </span>
  );
}
