import {existsSync, readFileSync} from 'node:fs'
import {dirname, join, relative} from 'node:path'

// An ESLint rule of the workspace: a file imports a package only when the package.json of its own package declares it
// (dependencies, devDependencies or peerDependencies), so that each package says what it uses and the workspace
// knows which packages depend on which (pnpm --filter "...[origin/main]").
// Tests, configurations, scripts and the end-to-end tests may also use the tools of the root package.json.
const ROOT = dirname(dirname(new URL(import.meta.url).pathname))
const declared = new Map()
const dependenciesOf = (packageJson) => {
    if (!declared.has(packageJson)) {
        const {name, dependencies = {}, devDependencies = {}, peerDependencies = {}} = JSON.parse(readFileSync(packageJson, 'utf-8'))
        declared.set(packageJson, {name, names: new Set([...Object.keys(dependencies), ...Object.keys(devDependencies), ...Object.keys(peerDependencies)])})
    }
    return declared.get(packageJson)
}
const packageJsonOf = (file) => {
    for (let dir = dirname(file); dir.startsWith(ROOT); dir = dirname(dir)) {
        const packageJson = join(dir, 'package.json')
        if (existsSync(packageJson)) return packageJson
    }
    return join(ROOT, 'package.json')
}
// "@scope/name/file.ts" → "@scope/name", "name/file" → "name"
const packageName = (specifier) => specifier.split('/').slice(0, specifier.startsWith('@') ? 2 : 1).join('/')
const isTooling = (file) => /\.test\.tsx?$|\.config\.[jt]s$|(^|\/)(scripts|e2e|test)\//.test(relative(ROOT, file))

export const declaredDependencies = {
    meta: {
        type: 'problem',
        docs: {description: 'a package imports only the packages its package.json declares'},
        messages: {undeclared: '"{{name}}" is not declared in {{packageJson}}: add it to its dependencies ("workspace:*" for a package of the workspace)'},
        schema: [],
    },
    create(context) {
        const file = context.filename
        const packageJson = packageJsonOf(file)
        const own = dependenciesOf(packageJson)
        const root = dependenciesOf(join(ROOT, 'package.json'))
        const check = (node) => {
            const specifier = node.source?.value
            if (typeof specifier !== 'string' || specifier.startsWith('.') || specifier.startsWith('/') || /^(node|virtual):/.test(specifier)) return
            const name = packageName(specifier)
            if (name === own.name || own.names.has(name) || (isTooling(file) && root.names.has(name))) return
            context.report({node: node.source, messageId: 'undeclared', data: {name, packageJson: relative(ROOT, packageJson)}})
        }
        return {ImportDeclaration: check, ExportNamedDeclaration: check, ExportAllDeclaration: check, ImportExpression: check}
    },
}
