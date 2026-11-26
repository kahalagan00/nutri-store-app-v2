import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  render,
  screen,
  cleanup,
  fireEvent,
  waitFor,
} from "@testing-library/react";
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

const LABELS = {
  name: "Full Name",
  email: "Email",
  symptoms: "Symptoms",
  height: "Height (m)",
  weight: "Weight (kg)",
  password: "Password",
  passwordConfirm: "Confirm Password",
};

// Fills valid required fields, overridden or extended by `fields`, and submits.
// Empty strings leave a field blank.
const fillAndSubmit = async (
  fields: Partial<Record<keyof typeof LABELS, string>>,
) => {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <SignUpPage setIsAuthenticated={vi.fn()} />
    </MemoryRouter>,
  );
  const values = {
    name: "Jane Doe",
    email: "jane@example.com",
    password: "password123",
    passwordConfirm: "password123",
    ...fields,
  };
  fireEvent.change(screen.getByLabelText("Date of birth"), {
    target: { value: "1990-05-01" },
  });
  for (const [field, value] of Object.entries(values)) {
    if (value) {
      await user.click(
        screen.getByLabelText(LABELS[field as keyof typeof LABELS]),
      );
      await user.paste(value);
    }
  }
  await user.click(screen.getByRole("button", { name: "Confirm" }));
  return user;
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

describe("SignUpPage password confirmation", () => {
  it("clears the mismatch error when the password field is fixed", async () => {
    const user = await fillAndSubmit({ passwordConfirm: "password124" });

    expect(signupMock).not.toHaveBeenCalled();
    expect(
      await screen.findByText("Passwords do not match"),
    ).toBeInTheDocument();

    // Fix the password, not the confirmation
    await user.type(screen.getByLabelText("Password"), "{Backspace}4");

    await waitFor(() =>
      expect(
        screen.queryByText("Passwords do not match"),
      ).not.toBeInTheDocument(),
    );
  });

  it("rejects passwords over 72 bytes, counting multi-byte characters", async () => {
    // 36 two-byte characters = 72 bytes is allowed; 37 is not
    await fillAndSubmit({
      password: "é".repeat(37),
      passwordConfirm: "é".repeat(37),
    });

    expect(signupMock).not.toHaveBeenCalled();
    expect(
      await screen.findByText(/Password must be at most 72 characters/),
    ).toBeInTheDocument();
  });

  it("accepts a 72-byte password", async () => {
    await fillAndSubmit({
      password: "é".repeat(36),
      passwordConfirm: "é".repeat(36),
    });

    expect(signupMock).toHaveBeenCalledTimes(1);
  });
});

describe("SignUpPage email", () => {
  it.each(["foo bar@x.co", "a@b.c junk", "a@b@c.com", "no-at-sign.com"])(
    "rejects %j",
    async (email) => {
      await fillAndSubmit({ email });

      expect(signupMock).not.toHaveBeenCalled();
      expect(
        await screen.findByText("Please provide a valid email address"),
      ).toBeInTheDocument();
    },
  );

  it("rejects emails over 254 characters", async () => {
    await fillAndSubmit({ email: `${"a".repeat(245)}@example.com` });

    expect(signupMock).not.toHaveBeenCalled();
    expect(
      await screen.findByText("Email must be 254 characters or less"),
    ).toBeInTheDocument();
  });
});

describe("SignUpPage text trimming and limits", () => {
  it("rejects a name of only spaces as missing", async () => {
    await fillAndSubmit({ name: "   " });

    expect(signupMock).not.toHaveBeenCalled();
    expect(
      await screen.findByText("This field is required"),
    ).toBeInTheDocument();
  });

  it("trims name, email and symptoms before sending", async () => {
    await fillAndSubmit({
      name: "  Jane Doe  ",
      email: "  jane@example.com ",
      symptoms: " fatigue ",
    });

    expect(signupMock).toHaveBeenCalledTimes(1);
    const data = signupMock.mock.calls[0][0];
    expect(data.name).toBe("Jane Doe");
    expect(data.email).toBe("jane@example.com");
    expect(data.symptoms).toBe("fatigue");
  });

  it("does not trim the password", async () => {
    await fillAndSubmit({
      password: " password123 ",
      passwordConfirm: " password123 ",
    });

    expect(signupMock.mock.calls[0][0].password).toBe(" password123 ");
  });

  it.each([
    ["name", 101, "Name must be 100 characters or less"],
    ["symptoms", 501, "Symptoms must be 500 characters or less"],
  ] as const)("rejects a %s over the limit", async (field, length, message) => {
    await fillAndSubmit({ [field]: "a".repeat(length) });

    expect(signupMock).not.toHaveBeenCalled();
    expect(await screen.findByText(message)).toBeInTheDocument();
  });
});
