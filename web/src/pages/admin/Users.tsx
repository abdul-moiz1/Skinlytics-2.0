import { Ban, ShieldCheck, ShieldOff, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { AdminPageHeader } from "@/components/admin/AdminShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ConfirmDialog } from "@/components/feature/ConfirmDialog";
import { useAuth } from "@/lib/auth";
import { errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import {
  useAdminUsers,
  useToggleUserAdmin,
  useToggleUserBan,
} from "@/hooks/useAdmin";

export default function Users() {
  const { user: me } = useAuth();
  const { data: users, isLoading } = useAdminUsers();
  const toggleAdmin = useToggleUserAdmin();
  const toggleBan = useToggleUserBan();

  async function handleToggleAdmin(userId: number) {
    try {
      const result = await toggleAdmin.mutateAsync(userId);
      toast.success(result.message);
    } catch (err) {
      toast.error(errorMessage(err, "Could not update admin status."));
    }
  }

  async function handleToggleBan(userId: number) {
    try {
      const result = await toggleBan.mutateAsync(userId);
      toast.success(result.message);
    } catch (err) {
      toast.error(errorMessage(err, "Could not update ban status."));
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Manage Users"
        description="View users, promote admins, and ban accounts. Super-admin only."
      />

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : !users || users.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground">
            No users found.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Username</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => {
                const isMe = u.id === me?.id;
                const canAct = !isMe && !u.is_super_admin;
                return (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{u.username}</TableCell>
                    <TableCell className="text-muted-foreground">{u.email}</TableCell>
                    <TableCell>
                      {u.is_super_admin ? (
                        <Badge variant="super">Super Admin</Badge>
                      ) : u.is_admin ? (
                        <Badge variant="admin">Admin</Badge>
                      ) : (
                        <Badge variant="outline">User</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {u.is_active ? (
                        <Badge variant="active">Active</Badge>
                      ) : (
                        <Badge variant="banned">Banned</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(u.created_at)}
                    </TableCell>
                    <TableCell className="text-right">
                      {isMe ? (
                        <span className="text-sm text-muted-foreground">You</span>
                      ) : !canAct ? (
                        <span className="text-sm text-muted-foreground">—</span>
                      ) : (
                        <div className="flex flex-wrap items-center justify-end gap-2">
                          <ConfirmDialog
                            destructive={u.is_admin}
                            title={
                              u.is_admin
                                ? `Revoke admin from ${u.username}?`
                                : `Make ${u.username} an admin?`
                            }
                            description={
                              u.is_admin
                                ? "They will lose access to admin tools."
                                : "They will gain access to all admin tools (Blog, Quiz, Products, Skin Types, Ingredients)."
                            }
                            confirmLabel={u.is_admin ? "Revoke Admin" : "Make Admin"}
                            onConfirm={() => handleToggleAdmin(u.id)}
                            trigger={
                              <Button
                                size="sm"
                                variant={u.is_admin ? "outline" : "secondary"}
                              >
                                {u.is_admin ? (
                                  <>
                                    <ShieldOff className="h-3.5 w-3.5" />
                                    Revoke Admin
                                  </>
                                ) : (
                                  <>
                                    <ShieldCheck className="h-3.5 w-3.5" />
                                    Make Admin
                                  </>
                                )}
                              </Button>
                            }
                          />
                          <ConfirmDialog
                            destructive={u.is_active}
                            title={
                              u.is_active
                                ? `Ban ${u.username}?`
                                : `Unban ${u.username}?`
                            }
                            description={
                              u.is_active
                                ? "They will be unable to log in until you unban them."
                                : "They will be able to log in again."
                            }
                            confirmLabel={u.is_active ? "Ban" : "Unban"}
                            onConfirm={() => handleToggleBan(u.id)}
                            trigger={
                              <Button
                                size="sm"
                                variant={u.is_active ? "destructive" : "secondary"}
                              >
                                {u.is_active ? (
                                  <>
                                    <Ban className="h-3.5 w-3.5" />
                                    Ban
                                  </>
                                ) : (
                                  <>
                                    <UserCheck className="h-3.5 w-3.5" />
                                    Unban
                                  </>
                                )}
                              </Button>
                            }
                          />
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
