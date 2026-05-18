import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const schema = z.object({
  email: z.string().email("Invalid email address."),
  password: z.string().min(1, "Password is required."),
});

type FormValues = z.infer<typeof schema>;

export default function AdminLogin() {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  if (isAuthenticated) {
    return <Navigate to={user?.is_admin ? "/admin" : "/"} replace />;
  }

  async function onSubmit(values: FormValues) {
    try {
      const result = await login(values);
      if (!result.user.is_admin) {
        toast.error("Admin access required.");
        navigate("/", { replace: true });
        return;
      }

      toast.success("Welcome to the admin workspace.");
      const from =
        (location.state as { from?: { pathname?: string } } | null)?.from
          ?.pathname;
      const target = from?.startsWith("/admin") ? from : "/admin";
      navigate(target, { replace: true });
    } catch (err) {
      toast.error(errorMessage(err, "Admin login failed."));
    }
  }

  return (
    <div className="flex min-h-screen bg-[#f3f5ef]">
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <Card className="w-full max-w-md border-border shadow-xl-soft">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex justify-center">
              <Logo size="lg" />
            </div>
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-forest-dark text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <CardTitle className="font-sans text-2xl">Admin Login</CardTitle>
            <CardDescription>
              Sign in to manage Skinlytics content and recommendation data.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-4"
                noValidate
              >
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input
                          type="email"
                          autoComplete="email"
                          placeholder="Admin email"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          autoComplete="current-password"
                          placeholder="Admin password"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="submit"
                  className="w-full"
                  size="lg"
                  disabled={form.formState.isSubmitting}
                >
                  {form.formState.isSubmitting ? "Signing in..." : "Enter admin"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
