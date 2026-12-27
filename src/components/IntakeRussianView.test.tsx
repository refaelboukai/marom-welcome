import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { russianBilingualView } from "./IntakeRussianView";
import LikertScale from "./LikertScale";
import { likertLabels, likertLabelsCharacterizes } from "@/data/questionnaires";

describe("bilingual presentation keeps the existing response mechanism", () => {
  it("keeps Hebrew underneath Russian, with separate directions", () => {
    const { container } = render(<>{russianBilingualView(<p>אני מרוצה מחיי</p>, true)}</>);
    expect(container.querySelector('[lang="ru"]')).toHaveTextContent("Я довольна своей жизнью");
    expect(container.querySelector('[lang="he"]')).toHaveTextContent("אני מרוצה מחיי");
    expect(container.querySelector('[lang="ru"]')?.nextElementSibling).toHaveAttribute("lang", "he");
    expect(container.querySelector('[lang="ru"]')).toHaveAttribute("dir", "ltr");
    expect(container.querySelector('[lang="he"]')).toHaveAttribute("dir", "rtl");
    cleanup();
  });
  it("does not translate any ordinary Hebrew view", () => {
    const original = <p>אני מרוצה מחיי</p>;
    expect(russianBilingualView(original, false)).toBe(original);
  });
  it.each([[likertLabels], [likertLabelsCharacterizes]])("keeps every selected numeric answer unchanged", (labels) => {
    const onChange = vi.fn();
    render(<LikertScale bilingualRussian gender="female" questionNumber={1} questionText="אני מרוצה מחיי" labels={labels} onChange={onChange} />);
    for (const [index, button] of screen.getAllByRole("button").entries()) {
      fireEvent.click(button);
      expect(onChange).toHaveBeenLastCalledWith(index + 1);
    }
    expect(onChange).toHaveBeenCalledTimes(5);
    cleanup();
  });
});
