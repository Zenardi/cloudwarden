import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { COPY } from "../lib/copy";

// The login page asks the backend for the IdP authorization URL. Mock it so we
// never touch the network (and never assign window.location in the success path).
const fetchLoginUrl = vi.fn();
vi.mock("../lib/auth", () => ({ fetchLoginUrl: () => fetchLoginUrl() }));

import LoginPage from "./page";

afterEach(() => fetchLoginUrl.mockReset());

describe("login page", () => {
  it("test_login_page_renders_brand_and_heading", () => {
    render(<LoginPage />);
    // The M15.2 Brand lockup exposes a single accessible name.
    expect(screen.getByRole("img", { name: "CloudWarden" })).toBeInTheDocument();
    // A welcoming heading and the primary CTA both come from the copy module.
    expect(screen.getByRole("heading", { name: COPY.login.heading })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: COPY.login.cta })).toBeInTheDocument();
  });

  it("test_error_state_renders_actionable_message_from_copy", async () => {
    fetchLoginUrl.mockRejectedValueOnce(new Error("ECONNREFUSED 127.0.0.1:8000"));
    render(<LoginPage />);

    fireEvent.click(screen.getByRole("button", { name: COPY.login.cta }));

    const alert = await screen.findByRole("alert");
    // Human + actionable copy, not the raw exception.
    expect(alert).toHaveTextContent(COPY.login.errorTitle);
    expect(alert).toHaveTextContent(COPY.login.errorBody);
    expect(alert).not.toHaveTextContent("ECONNREFUSED");
    // …and a retry affordance so the user isn't stuck.
    expect(screen.getByRole("button", { name: COPY.login.retry })).toBeInTheDocument();
  });
});
