import Link from "next/link";

export default function Home() {
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-semibold">SaaS File Management System</h1>
      <p className="text-neutral-600">
        Login to manage folders and files. Admin can manage subscription packages.
      </p>
      <div className="flex gap-3">
        <Link className="rounded-lg bg-black px-4 py-2 text-white" href="/login">
          Login
        </Link>
        <Link className="rounded-lg border px-4 py-2" href="/register">
          Register
        </Link>
      </div>
    </div>
  );
}