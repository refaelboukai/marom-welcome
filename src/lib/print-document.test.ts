import { describe, expect, it, vi } from "vitest";
import { printDocument } from "./print-document";

describe("document-only printing", () => {
  it("prints all supplied approval pages after preparing the document", async () => {
    const write = vi.fn();
    const print = vi.fn();
    const win = {
      closed: false, focus: vi.fn(), print,
      document: { open: vi.fn(), close: vi.fn(), write, fonts: { ready: Promise.resolve() }, images: [] },
    } as unknown as Window;
    await printDocument(["<p>Trip details</p>", "<p>Signed approval</p>"], "Trip approval", win);
    expect(write.mock.calls[0][0]).toContain("<section class=\"document-page\"><p>Trip details</p></section><section class=\"document-page\"><p>Signed approval</p></section>");
    expect(write.mock.calls[0][0]).toContain("break-before:page");
    expect(print).toHaveBeenCalledOnce();
  });
  it("escapes names in the title instead of inserting executable markup", async () => {
    const write = vi.fn();
    const win = {
      closed: false, focus: vi.fn(), print: vi.fn(),
      document: { open: vi.fn(), close: vi.fn(), write, fonts: { ready: Promise.resolve() }, images: [] },
    } as unknown as Window;
    await printDocument(["<p>Approval</p>"], "</title><script>alert(1)</script>", win);
    expect(write.mock.calls[0][0]).not.toContain("<script>");
    expect(write.mock.calls[0][0]).toContain("&lt;/title&gt;");
  });
});