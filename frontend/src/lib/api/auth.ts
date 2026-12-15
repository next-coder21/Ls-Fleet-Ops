export interface Membership {
  organization_id: string;
  slug: string;
  name: string;
}

export interface FleetSession {
  user: { display_name: string };
  organization: { name: string };
}

const authPath = "/api/v1/auth";

export async function signIn(email: string, password: string, organizationSlug?: string) {
  const response = await fetch(`${authPath}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, organization_slug: organizationSlug }),
  });

  if (response.ok) return { session: await response.json() as FleetSession };
  if (response.status === 409) {
    const { memberships } = await response.json() as { memberships: Membership[] };
    return { memberships };
  }
  if (response.status === 401) return { message: "Check your email and password and try again." };
  if (response.status === 429) return { message: "Too many sign-in attempts. Wait a minute and try again." };
  return { message: "Sign-in is unavailable. Try again shortly." };
}

export async function readSession(signal: AbortSignal) {
  const response = await fetch(`${authPath}/session`, { cache: "no-store", signal });
  return response.ok ? await response.json() as FleetSession : null;
}

export async function signOut() {
  const csrf = document.cookie.split("; ")
    .find((cookie) => cookie.startsWith("fleet_csrf="))
    ?.slice("fleet_csrf=".length);
  const response = await fetch(`${authPath}/logout`, {
    method: "POST",
    headers: { "X-CSRF-Token": csrf ?? "" },
  });
  return response.ok || response.status === 401;
}
