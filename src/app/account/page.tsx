"use client";
import { Suspense } from "react";
import AccountPage from "./account-client";
export default function Page() { return <Suspense fallback={<main className="account-shell"><p>Loading…</p></main>}><AccountPage/></Suspense>; }
