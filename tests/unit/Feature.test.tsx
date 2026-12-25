import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { createMockRoom } from "@baditaflorin/mesh-common/testing";
import { Feature } from "../../src/Feature";
import { config } from "../../src/config";

describe("Feature (component)", () => {
  it("renders the app name when connected", () => {
    const room = createMockRoom();
    render(<Feature room={room} config={config} />);
    expect(screen.getByRole("heading", { name: config.appName })).toBeInTheDocument();
    expect(screen.getByText("$0.00")).toBeInTheDocument();
  });

  it("shows a connecting state when room is null", () => {
    render(<Feature room={null} config={config} />);
    expect(screen.getByRole("button", { name: "Save amount" })).toBeDisabled();
  });

  it("adds a local contribution", () => {
    render(<Feature room={createMockRoom({ peerId: "alex" })} config={config} />);
    fireEvent.change(screen.getByLabelText("Your contribution"), { target: { value: "24.5" } });
    fireEvent.click(screen.getByRole("button", { name: "Save amount" }));
    expect(screen.getAllByText("$24.50")).toHaveLength(2);
    expect(screen.getByText("You added $24.50.")).toBeInTheDocument();
  });

  it("shows who put money in, by name, in the currency of the room", () => {
    const room = createMockRoom({ peerId: "ana-phone" });
    room.doc.getMap("budget").set("mihai-phone", 30);
    room.doc.getMap("budget").set("late-phone", 5);
    room.doc.getMap("__mesh_names").set("mihai-phone", "Mihai");
    render(<Feature room={room} config={config} />);
    fireEvent.change(screen.getByLabelText("Your name"), { target: { value: "Ana" } });
    fireEvent.change(screen.getByLabelText("Your contribution"), { target: { value: "20" } });
    fireEvent.click(screen.getByRole("button", { name: "Save amount" }));
    const rows = () => screen.getAllByRole("listitem").map((row) => row.textContent);
    expect(rows()).toEqual(["Mihai$30.00", "No name yet$5.00", "Ana (you)$20.00"]);

    fireEvent.change(screen.getByLabelText(/Currency/), { target: { value: "lei" } });
    expect(room.doc.getMap("budget-settings").get("currency")).toBe("lei");
    expect(screen.getByText("55.00 lei")).toBeInTheDocument();
    expect(rows()[0]).toBe("Mihai30.00 lei");
  });
});
