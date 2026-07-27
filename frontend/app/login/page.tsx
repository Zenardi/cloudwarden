"use client";

import { useState } from "react";
import { Brand } from "../components/Brand";
import { COPY } from "../lib/copy";
import { fetchLoginUrl } from "../lib/auth";

/**
 * SSO login page (M11.3, branded in M15.8). "Sign in" asks the backend for the
 * identity provider's authorization URL and redirects the browser there; after
 * the IdP round-trip the `/api/auth/callback` sets a first-party session cookie
 * and the app is unlocked.
 *
 * All copy comes from the central microcopy module, and a failed sign-in shows a
 * human, actionable banner (with a retry) rather than the raw exception.
 */
export default function LoginPage() {
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  async function signIn() {
    setBusy(true);
    setFailed(false);
    try {
      window.location.href = await fetchLoginUrl();
    } catch {
      // The exception detail is intentionally dropped — it carries nothing the
      // user can act on. The banner tells them what to do instead.
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <section className="card login-card">
      <Brand variant="lockup" size={30} className="login-brand" />
      <h1>{COPY.login.heading}</h1>
      <p>{COPY.login.subheading}</p>
      <button className="primary" onClick={signIn} disabled={busy}>
        {busy ? COPY.login.ctaBusy : COPY.login.cta}
      </button>
      {failed ? (
        <div className="err banner" role="alert">
          <div>
            <strong>{COPY.login.errorTitle}</strong>
            <div className="err-detail">{COPY.login.errorBody}</div>
          </div>
          <button type="button" className="retry" onClick={signIn} disabled={busy}>
            {COPY.login.retry}
          </button>
        </div>
      ) : null}
    </section>
  );
}
