import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SubscriptionPicker from "./SubscriptionPicker";

// Drive the picker off a controllable scope-context stub so it can be tested in
// isolation from the provider's fetch/persistence (covered in subscriptionScope.test).
const setSubscription = vi.fn();
let scope: {
  subscription: string;
  subscriptions: Array<Record<string, unknown>>;
  ready: boolean;
  setSubscription: typeof setSubscription;
};

vi.mock("../lib/subscriptionScope", () => ({
  useSubscriptionScope: () => scope,
}));

const SUBS = [
  { subscription_id: "sub-a", display_name: "Prod", provider: "azure", is_default: true },
  { subscription_id: "sub-b", display_name: "Staging", provider: "azure", is_default: false },
  { subscription_id: "acc-1", display_name: "AWS Prod", provider: "aws", is_default: false },
];

beforeEach(() => {
  setSubscription.mockReset();
  scope = { subscription: "all", subscriptions: SUBS, ready: true, setSubscription };
});

describe("SubscriptionPicker", () => {
  it("lists an All-accounts option plus every configured account, grouped by cloud", () => {
    render(<SubscriptionPicker />);
    const select = screen.getByRole("combobox", { name: "Analysis account" });

    // The explicit aggregate option is always present.
    expect(within(select).getByRole("option", { name: "All accounts" })).toHaveValue("all");
    // Every configured account is offered.
    expect(within(select).getByRole("option", { name: "Prod" })).toHaveValue("sub-a");
    expect(within(select).getByRole("option", { name: "Staging" })).toHaveValue("sub-b");
    expect(within(select).getByRole("option", { name: "AWS Prod" })).toHaveValue("acc-1");
    // Grouped by provider via <optgroup> labels.
    const groups = select.querySelectorAll("optgroup");
    expect(Array.from(groups).map((g) => g.getAttribute("label"))).toEqual(["Azure", "AWS"]);
  });

  it("re-scopes to the chosen account on change", () => {
    render(<SubscriptionPicker />);
    fireEvent.change(screen.getByRole("combobox", { name: "Analysis account" }), {
      target: { value: "sub-b" },
    });
    expect(setSubscription).toHaveBeenCalledWith("sub-b");
  });

  it("returns to the aggregate ('all') scope when All accounts is chosen", () => {
    scope.subscription = "sub-a";
    render(<SubscriptionPicker />);
    fireEvent.change(screen.getByRole("combobox", { name: "Analysis account" }), {
      target: { value: "all" },
    });
    expect(setSubscription).toHaveBeenCalledWith("all");
  });

  it("reflects the current selection as the select value", () => {
    scope.subscription = "acc-1";
    render(<SubscriptionPicker />);
    expect(screen.getByRole("combobox", { name: "Analysis account" })).toHaveValue("acc-1");
  });

  it("is disabled until the account list is ready", () => {
    scope.ready = false;
    render(<SubscriptionPicker />);
    expect(screen.getByRole("combobox", { name: "Analysis account" })).toBeDisabled();
  });

  it("renders only the aggregate option when no accounts are configured", () => {
    scope.subscriptions = [];
    render(<SubscriptionPicker />);
    const select = screen.getByRole("combobox", { name: "Analysis account" });
    expect(within(select).getAllByRole("option")).toHaveLength(1);
    expect(select.querySelectorAll("optgroup")).toHaveLength(0);
  });
});
