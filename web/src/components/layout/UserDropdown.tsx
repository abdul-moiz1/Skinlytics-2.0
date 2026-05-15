import { ChevronDown, LogOut, Shield, ShieldCheck } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export function UserDropdown() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;
  const initial = user.username.charAt(0).toUpperCase();

  async function handleLogout() {
    await logout();
    navigate("/", { replace: true });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2 rounded-pill px-2 py-1 text-sm font-medium transition-colors hover:bg-beige focus:outline-none focus:ring-2 focus:ring-ring">
        <Avatar>
          <AvatarFallback>{initial}</AvatarFallback>
        </Avatar>
        <span className="hidden sm:inline">{user.username}</span>
        <ChevronDown className="h-4 w-4 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="flex flex-col gap-0.5">
          <span className="font-semibold">{user.username}</span>
          <span className="text-xs font-normal text-muted-foreground">{user.email}</span>
          {user.is_super_admin && (
            <span className="mt-1 flex items-center gap-1 text-xs text-forest-dark">
              <ShieldCheck className="h-3 w-3" /> Super Admin
            </span>
          )}
          {user.is_admin && !user.is_super_admin && (
            <span className="mt-1 flex items-center gap-1 text-xs text-forest">
              <Shield className="h-3 w-3" /> Admin
            </span>
          )}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/scan/history">My scan history</Link>
        </DropdownMenuItem>
        {user.is_admin && (
          <DropdownMenuItem asChild>
            <Link to="/admin">Admin dashboard</Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleLogout} className="text-status-danger">
          <LogOut className="mr-2 h-4 w-4" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
