import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { signUpUserApi } from "./apiUsers";

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

const signUp = () =>
  signUpUserApi(
    "Jane Doe",
    "jane@example.com",
    "password123",
    "password123",
    "1990-05-01",
    "",
  );

describe("signUpUserApi", () => {
  it("falls back to a sign-up message when the error body isn't JSON", async () => {
    fetchMock.mockResolvedValue(
      new Response("<html>Bad Gateway</html>", { status: 502 }),
    );

    await expect(signUp()).rejects.toThrow(
      "Something went wrong when trying to sign up",
    );
  });

  it("uses the server's message when there is one", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ message: "Email already in use" }), {
        status: 400,
      }),
    );

    await expect(signUp()).rejects.toThrow("Email already in use");
  });
});
