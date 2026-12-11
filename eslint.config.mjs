// @ts-check
import eslintPluginPrettierRecommended from "eslint-plugin-prettier/recommended";
import tseslint from "typescript-eslint";

export default tseslint.config(
	{
		ignores: ["build/**", "bin/**", "admin/**", "test/**", "lib/**"],
	},
	// Uses the recommended rules from typescript-eslint
	...tseslint.configs.recommended,
	{
		files: ["**/*.ts"],
		languageOptions: {
			parserOptions: {
				project: "./tsconfig.json",
				tsconfigRootDir: import.meta.dirname,
			},
		},
		rules: {
			// Place to specify ESLint rules. Can be used to overwrite rules specified from the extended configs
			"@typescript-eslint/no-explicit-any": "off",
			"@typescript-eslint/no-use-before-define": [
				"error",
				{
					functions: false,
					typedefs: false,
					classes: false,
				},
			],
			"@typescript-eslint/no-unused-vars": [
				"error",
				{
					ignoreRestSiblings: true,
					argsIgnorePattern: "^_",
					// The default up to typescript-eslint 7
					caughtErrors: "none",
				},
			],
			"@typescript-eslint/no-non-null-assertion": "off", // This is necessary for Map.has()/get()!
			// Allows `import x = require("x")`, which this CommonJS adapter uses
			"@typescript-eslint/no-require-imports": [
				"error",
				{ allowAsImport: true },
			],
			"@typescript-eslint/no-inferrable-types": [
				"error",
				{
					ignoreProperties: true,
					ignoreParameters: true,
				},
			],
			"@typescript-eslint/ban-ts-comment": [
				"error",
				{
					"ts-expect-error": false,
					"ts-ignore": true,
					"ts-nocheck": true,
					"ts-check": false,
				},
			],
			"@typescript-eslint/restrict-template-expressions": [
				"error",
				{
					allowNumber: true,
					allowBoolean: true,
					// This is necessary to log errors
					// TODO: Consider switching to false when we may annotate catch clauses
					allowAny: true,
					allowNullish: true,
				},
			],
			"@typescript-eslint/no-misused-promises": [
				"error",
				{
					checksVoidReturn: false,
				},
			],
			// We can turn this on from time to time but in general these rules
			// make our lives harder instead of easier
			"@typescript-eslint/no-unsafe-assignment": "off",
			"@typescript-eslint/no-unsafe-member-access": "off",
			"@typescript-eslint/no-unsafe-return": "off",
			"@typescript-eslint/no-unsafe-call": "off",

			// Although this rule makes sense, it takes about a second to execute (and we don't need it)
			"@typescript-eslint/no-implied-eval": "off",

			"@typescript-eslint/explicit-module-boundary-types": [
				"warn",
				{ allowArgumentsExplicitlyTypedAsAny: true },
			],
			"@typescript-eslint/no-this-alias": "off",

			// Make sure type imports are used where necessary
			"@typescript-eslint/consistent-type-imports": [
				"error",
				{
					fixStyle: "inline-type-imports",
					disallowTypeAnnotations: false,
				},
			],
			"@typescript-eslint/consistent-type-exports": "error",
		},
	},
	{
		files: ["**/*.test.ts"],
		rules: {
			"@typescript-eslint/explicit-function-return-type": "off",
			// chai assertions like `expect(x).to.be.true` are expressions
			"@typescript-eslint/no-unused-expressions": "off",
		},
	},
	// Enables eslint-plugin-prettier and eslint-config-prettier. Must be the last entry.
	eslintPluginPrettierRecommended,
);
