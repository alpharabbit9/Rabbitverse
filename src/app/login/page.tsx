import { signInWithGoogle, signInWithPassword } from "@/app/auth/actions";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { LoginExperience } from "@/components/auth/login-experience";

const ERRORS: Record<string, string> = {
  auth: "Sign-in didn’t complete. Please try again.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const message = error ? (ERRORS[error] ?? "Something went wrong. Try again.") : null;

  return (
    <LoginExperience
      configured={isSupabaseConfigured}
      // The recruiter demo panel is on unless SHOW_DEMO_LOGIN=false — a
      // server-only switch, so it can be turned off in Vercel without a deploy
      // of new code (just a redeploy to pick the variable up).
      showDemo={process.env.SHOW_DEMO_LOGIN !== "false"}
      message={message}
      signIn={signInWithGoogle}
      signInWithPassword={signInWithPassword}
    />
  );
}
