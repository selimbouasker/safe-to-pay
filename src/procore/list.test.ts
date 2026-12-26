import { expect, it, vi } from "vitest";
import { readProcore } from "./client";
import { readProcoreList } from "./list";

vi.mock("./client", () => ({ readProcore: vi.fn() }));

it("reads every page of a long list", async () => {
  vi.mocked(readProcore).mockImplementation(async (path) => Array(path.endsWith("&page=1") ? 100 : 3).fill({}));
  expect(await readProcoreList("/rest/v1.0/requisitions?project_id=1")).toHaveLength(103);
});
