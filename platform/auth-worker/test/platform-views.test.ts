import { describe, expect, it } from "vitest";
import {
  renderHomePage,
  renderUserCreationPage,
  renderUserOverviewPage,
} from "../../../apps/platform/src/ui/views";

async function html(response: Response) {
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toContain("text/html");
  return response.text();
}

describe("platform page rendering", () => {
  it("renders the signed-in home page and administrator tools for admins", async () => {
    const output = await html(renderHomePage({
      email: "admin@benedix.co",
      role: "admin",
    }));

    expect(output).toContain("Welcome,");
    expect(output).toContain("Admin Tools");
    expect(output).toContain("Create User");
    expect(output).toContain("User Overview");
    expect(output).toContain("Personal Apps");
    expect(output).toContain("Family Apps");
  });

  it("does not render administrator tools for standard users", async () => {
    const output = await html(renderHomePage({
      email: "member@benedix.co",
      role: "user",
    }));

    expect(output).toContain("Welcome,");
    expect(output).toContain("member@benedix.co");
    expect(output).not.toContain("Admin Tools");
    expect(output).not.toContain("Create User");
  });

  it("escapes account data before inserting it into page markup", async () => {
    const output = await html(renderHomePage({
      email: 'name<script>alert("x")</script>@benedix.co',
      role: "user",
    }));

    expect(output).toContain("&lt;script&gt;");
    expect(output).not.toContain('<script>alert("x")</script>');
  });

  it("renders the user creation form with the minimum password length", async () => {
    const output = await html(renderUserCreationPage());

    expect(output).toContain("Create a new Benedix account");
    expect(output).toContain('name="email"');
    expect(output).toContain('minlength="14"');
    expect(output).toContain("/api/users");
  });

  it("renders the user overview and loads users from the central API", async () => {
    const output = await html(renderUserOverviewPage());

    expect(output).toContain("Accounts currently registered");
    expect(output).toContain('id="users"');
    expect(output).toContain("https://auth.benedix.co/api/users");
  });
});
