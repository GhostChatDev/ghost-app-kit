import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import ts from "typescript";
import { appDelegate, NATIVE, needsParts } from "../scripts/phone.ts";

test("a phone project made before push messages still installs the missing push part", () => {
  assert.equal(needsParts((path) => path !== "node_modules/@capacitor/push-notifications"), true);
});

test("nothing is installed again when every part is there", () => {
  const asked: string[] = [];
  assert.equal(needsParts((path) => (asked.push(path), true)), false);
  assert.ok(asked.includes("node_modules/@capacitor/push-notifications"));
  assert.ok(asked.every((path) => !path.includes("@^")), "version marks are not part of the folder name");
});

// The file npm run phone writes, read by TypeScript next to the rest of the app. The stand-ins copy the shapes of Capacitor 9.
test("the phone file that is written fits the app it is written into", () => {
  const at = resolve("src/native/index.ts"), parts = resolve("src/native/parts.d.ts");
  const mine: Record<string, string> = { [at]: NATIVE, [parts]: `type Handle = { remove(): Promise<void> };
    declare module "@capacitor/core" { export const Capacitor: { isNativePlatform(): boolean; getPlatform(): string } }
    declare module "@capacitor/app" { export const App: { addListener(n: "appUrlOpen", f: (e: { url: string }) => void): Promise<Handle> } }
    declare module "@capacitor/browser" { export const Browser: { open(o: { url: string }): Promise<void>; close(): Promise<void>; addListener(n: "browserFinished", f: () => void): Promise<Handle> } }
    declare module "@capacitor/share" { export const Share: { share(o: { text?: string; files?: string[] }): Promise<{ activityType?: string }> } }
    declare module "@capacitor/filesystem" { export enum Directory { Cache = "CACHE" } export enum Encoding { UTF8 = "utf8" } export const Filesystem: { writeFile(o: { path: string; data: string; directory: Directory; encoding: Encoding }): Promise<{ uri: string }> } }
    declare module "@capacitor/local-notifications" { type P = { display: "prompt" | "denied" | "granted" }; export const LocalNotifications: { checkPermissions(): Promise<P>; requestPermissions(): Promise<P>; getPending(): Promise<{ notifications: { id: number }[] }>; cancel(o: { notifications: { id: number }[] }): Promise<void>; schedule(o: { notifications: { id: number; title: string; body: string; schedule: { at: Date } }[] }): Promise<unknown> } }
    declare module "@capacitor/push-notifications" { export const PushNotifications: { requestPermissions(): Promise<{ receive: "prompt" | "denied" | "granted" }>; register(): Promise<void>; unregister(): Promise<void>; addListener(n: "registration", f: (t: { value: string }) => void): Promise<Handle>; addListener(n: "pushNotificationActionPerformed", f: (a: { notification: { data: any } }) => void): Promise<Handle> } }` };
  const { options } = ts.parseJsonConfigFileContent(JSON.parse(readFileSync("tsconfig.json", "utf8")), ts.sys, ".");
  const host = ts.createCompilerHost(options), read = host.readFile, has = host.fileExists;
  host.readFile = (f) => mine[resolve(f)] ?? read(f);
  host.fileExists = (f) => resolve(f) in mine || has(f);
  host.getSourceFile = (f, v) => { const text = host.readFile(f); return text === undefined ? undefined : ts.createSourceFile(f, text, v); };
  const program = ts.createProgram([at, parts, resolve("src/vite-env.d.ts")], options, host);
  const wrong = ts.getPreEmitDiagnostics(program).map((d) => `${d.file?.fileName ?? ""}: ${ts.flattenDiagnosticMessageText(d.messageText, " ")}`);
  assert.deepEqual(wrong, []);
});

test("the iPhone app passes Apple's answer on, once, and an app that already does is left alone", () => {
  const plain = "import Capacitor\n\nclass AppDelegate: UIResponder, UIApplicationDelegate {\n    func a() {\n    }\n}\n", once = appDelegate(plain);
  assert.match(once, /didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data\) \{\n\s+NotificationCenter\.default\.post\(name: \.capacitorDidRegisterForRemoteNotifications, object: deviceToken\)/);
  assert.match(once, /\.capacitorDidFailToRegisterForRemoteNotifications, object: error/);
  assert.equal(once.split("{").length, once.split("}").length);
  assert.ok(once.startsWith(plain.slice(0, plain.lastIndexOf("}"))) && once.endsWith("}\n"), "inside the class");
  assert.equal(appDelegate(once), once);
});
