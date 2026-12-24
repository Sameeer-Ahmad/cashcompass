import { signOut } from "firebase/auth";
import { CircleUser, LogOut } from "lucide-react";
import { Menu } from "@/components/ui/menu";
import { auth } from "@/lib/firebase";

export function AccountMenu() {
  return (
    <Menu
      label="Account"
      trigger={<CircleUser className="size-5" aria-hidden />}
      items={[
        { label: "Log out", icon: LogOut, onSelect: () => signOut(auth) },
      ]}
    />
  );
}
