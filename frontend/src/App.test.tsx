import { render, screen } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";

import App from "./App";

describe("App", () => {
  it("renders the DEALFLOW heading", () => {
    render(() => <App />);
    expect(screen.getByRole("heading", { name: "DEALFLOW" })).toBeInTheDocument();
  });
});
