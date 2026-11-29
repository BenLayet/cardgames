// Creates a new game from the template (templates/game/) and wires it into the application, not listed yet:
//   pnpm new-game <id> "<English name>" "<French name>"
//   pnpm new-game crapette "Russian Bank" "Crapette"
// <id> is the id of the game in camelCase (GameId); its package is games/<id in kebab-case>.
// Then: pnpm install, pnpm dev and open /?game=<id> (see CONTRIBUTING.md).
import {cpSync, existsSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync} from "node:fs";
import {join} from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const MARKER = "(pnpm new-game adds the new games above this line)";

const fail = (message: string): never => {
    console.error(message);
    process.exit(1);
};

const [id, english, french] = process.argv.slice(2);
if (!id || !english || !french) fail('Usage: pnpm new-game <id> "<English name>" "<French name>", for example: pnpm new-game crapette "Russian Bank" "Crapette"');
if (!/^[a-z][a-zA-Z0-9]*$/.test(id)) fail(`The id "${id}" must be in camelCase, letters and digits only, for example "batailleCorse".`);

const folder = id.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
const pascal = id.charAt(0).toUpperCase() + id.slice(1);
const target = join(ROOT, "games", folder);
if (existsSync(target)) fail(`games/${folder} exists already.`);

const fill = (text: string) => text
    .replaceAll("__folder__", folder)
    .replaceAll("__Name__", pascal)
    .replaceAll("__name__", id)
    .replaceAll("__id__", id)
    .replaceAll("__English__", english);

// the template, with the names of the game in the files and in their names
cpSync(join(ROOT, "templates", "game"), target, {recursive: true});
const fillAll = (dir: string) => {
    for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) fillAll(path);
        else writeFileSync(path, fill(readFileSync(path, "utf-8")));
        if (name !== fill(name)) renameSync(path, join(dir, fill(name)));
    }
};
fillAll(target);

// a line added above each marker of a file, with the indentation of the marker
const insert = (file: string, lines: Partial<Record<string, string>>) => {
    const path = join(ROOT, file);
    const text = readFileSync(path, "utf-8").split("\n").map(line => {
        const tag = /new-game:([a-z]+) /.exec(line)?.[1];
        const added = tag === undefined || !line.includes(MARKER) ? undefined : lines[tag];
        if (added === undefined) return line;
        const indent = /^\s*/.exec(line)?.[0] ?? "";
        return `${indent}${added}\n${line}`;
    }).join("\n");
    writeFileSync(path, text);
};

// the id of the game
const gamesModel = join(ROOT, "packages/game-api/src/games.model.ts");
const model = readFileSync(gamesModel, "utf-8");
if (!new RegExp(`GAME_IDS = \\[[^\\]]*"${id}"`).test(model)) {
    writeFileSync(gamesModel, model.replace(/(export const GAME_IDS = \[[^\]]*)\]/, `$1, "${id}"]`));
}

// the list of the games: a game shown "coming soon" on the home page is replaced by the new one
const gamesFile = join(ROOT, "apps/shell/src/games.ts");
const games = readFileSync(gamesFile, "utf-8");
const placeholder = new RegExp(`^ *\\{id: "${id}",.*\\},\\n`, "m");
if (placeholder.test(games)) {
    writeFileSync(gamesFile, games.replace(placeholder, match => `${/^ */.exec(match)?.[0] ?? ""}${id}Game,\n`));
    insert("apps/shell/src/games.ts", {imports: `import {${id}Game} from "@cardgames/${folder}";`});
} else {
    insert("apps/shell/src/games.ts", {imports: `import {${id}Game} from "@cardgames/${folder}";`, games: `${id}Game,`});
}
insert("apps/shell/src/components/app/app.component.store.ts", {
    imports: `import {${pascal}Store, type ${pascal}Dependencies} from "@cardgames/${folder}";`,
    dependencies: `& ${pascal}Dependencies`,
    fields: `readonly ${id}: ${pascal}Store;`,
    stores: `this.${id} = new ${pascal}Store(deps);`,
});
insert("apps/shell/src/components/app/app.component.view.tsx", {
    imports: `import {${pascal}} from "@cardgames/${folder}";`,
    screens: `{page === "${id}" && <${pascal} store={store.${id}} onHome={goHome}/>}`,
});
insert("apps/shell/src/configuration.tsx", {
    imports: `import {LocalStorage${pascal}SaveAdapter} from "@cardgames/${folder}";`,
    services: `const ${id}SaveService = new LocalStorage${pascal}SaveAdapter();`,
    configuration: `${id}SaveService,`,
});
insert("apps/shell/src/components/app/app.component.test.ts", {
    imports: `import {fake${pascal}SaveService} from "@cardgames/${folder}/test/fakes.ts";`,
    fakes: `${id}SaveService: fake${pascal}SaveService(),`,
});
insert("apps/shell/src/style/components/_components.css", {styles: `@import "@cardgames/${folder}/${folder}.css";`});

// the application depends on the new package
const shellPackage = join(ROOT, "apps/shell/package.json");
const shell = JSON.parse(readFileSync(shellPackage, "utf-8")) as { dependencies: Record<string, string> };
shell.dependencies[`@cardgames/${folder}`] = "workspace:*";
writeFileSync(shellPackage, `${JSON.stringify(shell, null, 2)}\n`);

// the texts of the template, in both languages ("tu" in French), to change with the game
const texts = {
    en: {name: english, description: "A new game, being made", turnOf: "{{name}}, draw a card or pass", draw: "Draw", pass: "Pass", points_one: "{{count}} point", points_other: "{{count}} points"},
    fr: {name: french, description: "Un nouveau jeu, en cours", turnOf: "{{name}}, pioche une carte ou passe", draw: "Piocher", pass: "Passer", points_one: "{{count}} point", points_other: "{{count}} points"},
};
// written as text, so that the files keep their order and their look
const addToObject = (json: string, key: string, entry: string) => {
    const start = json.indexOf(`\n  "${key}": {`);
    const end = json.indexOf("\n  }", start);
    return json.slice(0, end) + `,\n    ${entry}` + json.slice(end);
};
for (const [language, text] of Object.entries(texts)) {
    const path = join(ROOT, `apps/shell/src/locales/${language}/translation.json`);
    let json = readFileSync(path, "utf-8");
    const translation = JSON.parse(json) as Record<string, Record<string, string>>;
    if (!(id in translation.games)) json = addToObject(json, "games", `"${id}": ${JSON.stringify(text.name)}`);
    if (!(id in translation.gameDescriptions)) json = addToObject(json, "gameDescriptions", `"${id}": ${JSON.stringify(text.description)}`);
    const status = {turnOf: text.turnOf, draw: text.draw, pass: text.pass, points_one: text.points_one, points_other: text.points_other};
    json = json.replace(/\n}\n?$/, `,\n  "${id}Status": ${JSON.stringify(status, null, 2).replaceAll("\n", "\n  ")}\n}\n`);
    writeFileSync(path, json);
}

console.log(`games/${folder} is ready, not listed on the home page yet.
Next:
  pnpm install
  pnpm dev                 then open http://localhost:5173/?game=${id}
  pnpm --filter @cardgames/${folder} test
Then replace the rules of the template in games/${folder}/src/domain/ (see games/${folder}/README.md).`);
