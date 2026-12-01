import { sameClass, unversionedK8sClass } from "./k8sClass";

test("strips the version from versioned k8s class names", () => {
  expect(unversionedK8sClass("Pod.v1")).toBe("Pod");
  expect(unversionedK8sClass("Deployment.v1.apps")).toBe("Deployment.apps");
  expect(unversionedK8sClass("Widget.v1alpha2.example.io")).toBe(
    "Widget.example.io",
  );
  expect(unversionedK8sClass("Pod")).toBeUndefined();
});

test("matches identical or versionless k8s class names only", () => {
  expect(sameClass("k8s:Pod.v1", "k8s:Pod.v1")).toBe(true);
  expect(sameClass("k8s:Pod", "k8s:Pod.v1")).toBe(true);
  expect(sameClass("k8s:Deployment.apps", "k8s:Deployment.v1.apps")).toBe(true);
  expect(sameClass("k8s:Deployment", "k8s:Deployment.v1.apps")).toBe(false);
  expect(sameClass("k8s:Pod.v2", "k8s:Pod.v1")).toBe(false);
  expect(sameClass("k8s:Pod", "k8s:PodTemplate.v1")).toBe(false);
  expect(sameClass("log:application", "log:application.v1")).toBe(false);
});
