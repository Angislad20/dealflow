import { fireEvent, render, screen } from "@solidjs/testing-library";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setTheme, theme, toggleTheme } from "../../stores/theme";
import { Badge, Button, Card, Input } from "./index";

describe("UI primitives", () => {
  it("renders Button and handles click events", () => {
    const onClick = vi.fn();
    render(() => (
      <Button variant="primary" onClick={onClick}>
        Run Screening
      </Button>
    ));

    const button = screen.getByRole("button", { name: "Run Screening" });
    fireEvent.click(button);

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("renders Badge with text", () => {
    render(() => <Badge variant="success">Shortlisted</Badge>);
    expect(screen.getByText("Shortlisted")).toBeInTheDocument();
  });

  it("renders Card with title, subtitle and content", () => {
    render(() => (
      <Card title="Scoring Breakdown" subtitle="Deterministic Python engine">
        <p>84 / 100</p>
      </Card>
    ));

    expect(screen.getByRole("heading", { name: "Scoring Breakdown" })).toBeInTheDocument();
    expect(screen.getByText("Deterministic Python engine")).toBeInTheDocument();
    expect(screen.getByText("84 / 100")).toBeInTheDocument();
  });

  it("renders Input with label and error state", () => {
    render(() => <Input label="Minimum EBITDA" error="Required field" />);

    const input = screen.getByLabelText("Minimum EBITDA");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Required field")).toBeInTheDocument();
  });
});

describe("Theme store", () => {
  beforeEach(() => {
    window.localStorage.clear();
    setTheme("light");
  });

  it("toggles between light and dark themes and updates document root class", () => {
    expect(theme()).toBe("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    toggleTheme();

    expect(theme()).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(window.localStorage.getItem("dealflow-theme")).toBe("dark");
  });
});
