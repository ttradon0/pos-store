"use server";

import { redirect } from "next/navigation";
import { endSession, startSession } from "@/lib/auth";
import { checkPassword } from "@/lib/check-password";

export type LoginState = { error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const result = await checkPassword(formData.get("password"));
  if (!result.ok) return { error: result.error };
  await startSession();
  redirect("/sell");
}

export async function logout(): Promise<void> {
  await endSession();
  redirect("/login");
}
