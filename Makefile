.PHONY: all demo

# Pre-commit checks; requires Node.js, Go, percli, curl and network access.
all: node_modules/.deps-installed
	npm run type-check				# check TypeScript types
	npm run lint							# run the linter
	npm test									# run unit tests
	npm run test:integration	# run integration tests
	npm run build						# build the plugin module
	percli plugin test-schemas		# validate CUE schemas and examples
	percli plugin build					# build the Perses plugin package

# Reinstall after dependency manifests change or node_modules is removed.
node_modules/.deps-installed: package.json package-lock.json
	npm ci
	touch $@

demo:
	scripts/run-demo.sh
