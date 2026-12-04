import { expect, it } from "vitest";
import { applyArrowAction, drawArrows, readQuiver, type QuiverState } from "./quiver";

it("permits duplicate types and accepts all four arrow types", () => {
  const rolls = [0, .3, .56, .8, .91, .01];
  expect(drawArrows(() => rolls.shift()!)).toEqual(["ours", "loup", "chouette", "vipere", "vipere", "ours"]);
});

it("keeps a reserved sixth arrow when the sequence refills", () => {
  const draw: QuiverState["draw"] = ["ours", "loup", "ours", "loup", "vipere", "chouette"];
  const saved = applyArrowAction({ draw, next: 5, reserve: null }, "save", () => 0)!;
  expect(saved.state).toEqual({ draw: Array(6).fill("ours"), next: 0, reserve: "chouette" });
  expect(applyArrowAction(saved.state, "save")).toBeNull();
  const fired = applyArrowAction(saved.state, "shootReserve")!;
  expect(fired).toEqual({ arrow: "chouette", state: { ...saved.state, reserve: null } });
});

it("rejects malformed or out-of-range stored draws", () => {
  expect(readQuiver("{")).toBeNull();
  expect(readQuiver(JSON.stringify({ draw: Array(6).fill("ours"), next: 6, reserve: null }))).toBeNull();
  expect(readQuiver(JSON.stringify({ draw: Array(6).fill("fake"), next: 0, reserve: null }))).toBeNull();
  expect(readQuiver(JSON.stringify({ draw: Array(6).fill("ours"), next: 5, reserve: "fake" }))).toBeNull();
});
