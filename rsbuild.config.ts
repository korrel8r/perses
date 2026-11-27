import {
  ModuleFederationOptions,
  pluginModuleFederation,
} from "@module-federation/rsbuild-plugin";
import { defineConfig } from "@rsbuild/core";
import { pluginReact } from "@rsbuild/plugin-react";

export const assetPrefix = "/plugins/Korrel8rPerses/";

// The default config always builds production. Only the explicit demo config
// calls this factory with the demo entry point.
export function createConfig(graphPanelEntry: string) {
  const exposedModules: ModuleFederationOptions["exposes"] = [
    { "./Korrel8rDatasource": "./src/datasources/korrel8r-datasource" },
    { "./Korrel8rGraphPanel": graphPanelEntry },
  ];

  return defineConfig({
    server: {
      port: 3000 + Math.floor(Math.random() * 1000),
      strictPort: false,
      printUrls: process.env.PERSES_CLI
        ? ({ port, protocol }) => {
            // custom output for `percli plugin start` to detect port for dev server
            console.log(
              `[PERSES_PLUGIN] NAME="Korrel8rPerses" PORT="${port}" PROTOCOL="${protocol}"\n`,
            );
            console.log(`Local: ${protocol}://localhost:${port}`);
            return [];
          }
        : true,
      cors: { origin: "*" },
    },
    dev: { assetPrefix },
    source: { entry: { main: "./src/index-federation.ts" } },
    output: {
      assetPrefix,
      copy: [
        { from: "package.json" },
        { from: "README.md" },
        { from: "LICENSE", to: "./LICENSE", toType: "file" },
      ],
      distPath: {
        root: "dist",
        js: "__mf/js",
        css: "__mf/css",
        font: "__mf/font",
      },
    },
    plugins: [
      pluginReact(),
      pluginModuleFederation({
        name: "Korrel8rPerses",
        exposes: exposedModules,
        shared: {
          react: { requiredVersion: "18.2.0", singleton: true },
          "react-dom": { requiredVersion: "18.2.0", singleton: true },
          echarts: { singleton: true },
          "@mui/material": { singleton: true },
          // Transitive import from Perses components: no root package version to infer.
          "@mui/system": { requiredVersion: "^6.1.10", singleton: true },
          "@mui/private-theming": { singleton: true },
          "date-fns": { singleton: true },
          // Its ESM entry has no package.json for federation to discover.
          "date-fns-tz": {
            version: "3.2.0",
            requiredVersion: "^3.2.0",
            singleton: true,
          },
          lodash: { singleton: true },
          "@perses-dev/components": { singleton: true },
          "@perses-dev/plugin-system": { singleton: true },
          "@perses-dev/explore": { singleton: true },
          "@perses-dev/dashboards": { singleton: true },
          "@emotion/react": { requiredVersion: "^11.11.3", singleton: true },
          "@emotion/styled": { singleton: true },
          "@hookform/resolvers": { singleton: true },
          "@tanstack/react-query": { singleton: true },
          "react-hook-form": { singleton: true },
          "react-router-dom": { singleton: true },
        },
        dts: false,
        runtime: false,
        getPublicPath: `function() { return (window.PERSES_PLUGIN_ASSETS_PATH || window.PERSES_APP_CONFIG?.api_prefix || "") + "${assetPrefix}"; }`,
      }),
    ],
    tools: {
      htmlPlugin: false,
      rspack: (config) => {
        config.output = config.output || {};
        if (process.env.NODE_ENV !== "development") {
          config.output.publicPath = "auto";
        }
        return config;
      },
    },
  });
}

export default createConfig("./src/panels/korrel8r-graph-panel");
