import LoginForm from "@/components/login-form";

type LoginPageProps = {
  searchParams: Promise<{ registered?: string; verify?: string; deleted?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  return (
    <LoginForm
      showRegisteredMessage={params.registered === "1"}
      showVerifyMessage={params.verify === "sent"}
      showDeletedMessage={params.deleted === "1"}
    />
  );
}
