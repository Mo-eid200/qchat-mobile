// CSS files are used only by the web build; TypeScript just needs to know they exist.
declare module "*.css";
declare module "*.module.css" {
  const classes: Record<string, string>;
  export default classes;
}
