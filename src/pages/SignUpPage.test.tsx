import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { MemoryRouter } from "react-router-dom";
import SignUpPage from "./SignUpPage";

const signupMock = vi.hoisted(() => vi.fn());
vi.mock("../features/users/useSignUpUser", () => ({
  useSignUpUser: () => ({ signup: signupMock, isPending: false }),
}));

beforeEach(() => {
  signupMock.mockReset();
});

afterEach(() => {
  cleanup();
});

// Fills the required fields, plus any optional ones given, and submits
const fillAndSubmit = async (optional: {
  height?: string;
  weight?: string;
}) => {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <SignUpPage setIsAuthenticated={vi.fn()} />
    </MemoryRouter>,
  );
  await user.type(screen.getByLabelText("Full Name"), "Jane Doe");
  await user.type(screen.getByLabelText("Email"), "jane@example.com");
  fireEvent.change(screen.getByLabelText("Date of birth"), {
    target: { value: "1990-05-01" },
  });
  await user.type(screen.getByLabelText("Password"), "password123");
  await user.type(screen.getByLabelText("Confirm Password"), "password123");
  if (optional.height) {
    await user.type(screen.getByLabelText("Height (m)"), optional.height);
  }
  if (optional.weight) {
    await user.type(screen.getByLabelText("Weight (kg)"), optional.weight);
  }
  await user.click(screen.getByRole("button", { name: "Confirm" }));
};

describe("SignUpPage height and weight", () => {
  it("sends entered height and weight as numbers", async () => {
    await fillAndSubmit({ height: "1.75", weight: "70.5" });

    expect(signupMock).toHaveBeenCalledTimes(1);
    const data = signupMock.mock.calls[0][0];
    expect(data.height).toBe(1.75);
    expect(data.weight).toBe(70.5);
  });

  it("leaves empty height and weight out of the request body", async () => {
    await fillAndSubmit({});

    expect(signupMock).toHaveBeenCalledTimes(1);
    const data = signupMock.mock.calls[0][0];
    expect(data.height).toBeUndefined();
    expect(data.weight).toBeUndefined();
    const body = JSON.parse(JSON.stringify(data));
    expect(body).not.toHaveProperty("height");
    expect(body).not.toHaveProperty("weight");
  });

  it("still blocks out-of-range values", async () => {
    await fillAndSubmit({ height: "6", weight: "301" });

    expect(signupMock).not.toHaveBeenCalled();
    expect(
      await screen.findByText("Height must be 5 m or less"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Weight must be 300 kg or less"),
    ).toBeInTheDocument();
  });
  it.each([
    ["zero", "0", "0"],
    ["negative", "-1", "-5"],
  ])("blocks %s height and weight", async (_, height, weight) => {
    await fillAndSubmit({ height, weight });

    expect(signupMock).not.toHaveBeenCalled();
    expect(
      await screen.findByText("Height must be greater than 0"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Weight must be greater than 0"),
    ).toBeInTheDocument();
  });

  it("accepts the smallest positive step", async () => {
    await fillAndSubmit({ height: "0.01", weight: "0.01" });

    expect(signupMock).toHaveBeenCalledTimes(1);
  });
});
