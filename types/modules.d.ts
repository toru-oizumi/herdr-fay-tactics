declare module "gpui-kit" {
  export class View {}
  export function div(): import("./host.js").Element;
}
declare module "herdr" {
  export function spaces(): import("./host.js").Space[];
  export function agents(): import("./host.js").Agent[];
  export function machines(): import("./host.js").Machine[];
  export function props(): { scopeName?: string } | null;
  export function run(
    command: "agent.focus",
    args: { terminal: string },
  ): unknown;
}
