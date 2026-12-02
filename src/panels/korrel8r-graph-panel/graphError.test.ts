import {
  Korrel8rHTTPError,
  Korrel8rResponseError,
} from "../../datasources/korrel8r-datasource/korrel8r-datasource-types";
import { errorAdvice, graphErrorNotice, graphFailure } from "./graphError";

test("uses Korrel8r's JSON error message from an HTTP error body", () => {
  expect(
    graphErrorNotice(
      new Korrel8rHTTPError(400, "Bad Request", { error: "bad selector" }),
    ),
  ).toEqual({
    title: "Graph request failed (HTTP 400 Bad Request)",
    message: "bad selector",
    advice: "Check the graph query and datasource configuration.",
  });
});

test("falls back to the error message for blank or non-JSON bodies", () => {
  for (const body of ["", null, "plain text", { error: "  " }])
    expect(
      graphErrorNotice(new Korrel8rHTTPError(500, "Oops", body)).message,
    ).toBe("Korrel8r request failed: 500 Oops");
});

test("explains an OpenShift route with no backend", () => {
  const notice = graphErrorNotice(
    new Korrel8rHTTPError(
      503,
      "Service Unavailable",
      "<h1>Application is not available</h1>",
    ),
  );
  expect(notice.title).toBe("Korrel8r is unavailable (HTTP 503)");
  expect(notice.advice).toBeUndefined();
});

test("titles non-HTTP errors generically", () => {
  expect(graphErrorNotice(new Error("network down"))).toEqual({
    title: "Korrel8r graph request failed",
    message: "network down",
    advice:
      "Check the datasource URL, network connection, browser CORS, and Perses proxy.",
  });
});

test.each([
  [new Korrel8rHTTPError(401, "", "", "proxy"), /Perses proxy Secret/],
  [new Korrel8rHTTPError(403, "", "", "direct"), /Korrel8r credentials/],
  [new Korrel8rHTTPError(404, "", ""), /allowlist/],
  [new Korrel8rHTTPError(502, "", ""), /service endpoints/],
  [new Korrel8rHTTPError(500, "", ""), /server and Perses proxy logs/],
  [new Korrel8rResponseError({}), /API version/],
  [new Error("Korrel8r request timed out"), /timed out/],
])("advice for %p", (error, advice) => {
  expect(errorAdvice(error)).toMatch(advice);
});

test("graphFailure prefers the request error and reports error-bearing data", () => {
  expect(graphFailure(undefined, { nodes: [] })).toBeUndefined();
  expect(graphFailure(new Error("boom"), { error: "ignored" })?.message).toBe(
    "boom",
  );
  expect(graphFailure(null, { nodes: null, error: "backend" })).toEqual({
    title: "Korrel8r graph request failed",
    message: "backend",
    advice: "Check the graph query and datasource configuration.",
  });
  // Any {"error": ...} body is a failure, even with a non-string payload:
  // it must never render as an empty graph.
  expect(graphFailure(null, { nodes: [], error: 42 })).toBeDefined();
});
