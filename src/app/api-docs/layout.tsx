import { notFound } from "next/navigation";

export default function ApiDocsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // dokumentacija API-ja postoji samo u razvoju
  if (process.env.NODE_ENV === "production") notFound();
  return <>{children}</>;
}