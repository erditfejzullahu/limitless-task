import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import GlobalError from "./global-error";

it("brings its own page, because the layout is what failed", () => {
  const html = renderToStaticMarkup(<GlobalError error={new Error("No")} />);
  const page = new DOMParser().parseFromString(html, "text/html");

  expect(html).toMatch(/^<html lang="en">/);
  expect(page.title).toBe("Something went wrong");
  expect(page.querySelector("button")?.textContent).toBe("Reload");
});
