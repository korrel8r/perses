# Korrel8r Perses plugin: development checks.
#
# Targets from perses/plugins (lint-plugins, test-schemas-plugins, build, test, checklicense, checkdocs, ...) come
# from Makefile.upstream, a copy synced by scripts/sync-upstream.sh. This file adds the checks and tooling that are
# specific to this repository.

# The Go toolchain required by the Perses scripts may be newer than the installed one.
export GOTOOLCHAIN ?= auto

.PHONY: all
.DEFAULT_GOAL := all

# Pre-commit checks; requires Node.js 24, npm 11, Go, percli, cue, mdox, curl and network access.
all: node_modules/.deps-installed
	npm run type-check          # TypeScript types
	npm run lint                # oxlint, React Compiler and React Doctor rules
	npm run format:check        # oxfmt
	npm run test                # unit tests
	$(MAKE) test-demo           # demo tests
	$(MAKE) test-integration    # tests against a local Korrel8r server
	$(MAKE) test-sdk            # Go SDK tests
	$(MAKE) golangci-lint       # Go SDK lint (golangci-lint v2.14)
	$(MAKE) test-schemas-plugins # CUE schemas, with percli
	$(MAKE) lint-plugins        # plugin package.json conventions
	$(MAKE) checklicense        # license headers
	$(MAKE) checkformat-cue     # CUE format
	$(MAKE) checkdocs           # markdown format and links
	$(MAKE) build               # build the plugin (percli plugin build)

include Makefile.upstream

# Reinstall after dependency manifests change or node_modules is removed.
node_modules/.deps-installed: package.json package-lock.json korrel8r/package.json
	npm ci
	touch $@

.PHONY: test-sdk
test-sdk:
	cd korrel8r && go test -count=1 ./...

.PHONY: test-demo
test-demo: node_modules/.deps-installed
	npx vitest run --config demo/vitest.config.ts

.PHONY: test-integration
test-integration: node_modules/.deps-installed
	scripts/test-local-korrel8r.sh

.PHONY: demo
demo:
	scripts/run-demo.sh

# Remove build artifacts and force a dependency reinstall on the next `make all`.
.PHONY: clean
clean:
	rm -rf korrel8r/dist korrel8r/lib dist *.tar.gz korrel8r/*.tar.gz .turbo
	rm -f node_modules/.deps-installed
