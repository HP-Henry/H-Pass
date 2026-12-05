import { Suspense } from "react";
import VerifyClient from "./verify-client";

export default function VerifyPage() {
  return (
    <Suspense fallback={<main className="account-shell"><p>Loading verification…</p></main>}>
      <VerifyClient />
    </Suspense>
  );
}
