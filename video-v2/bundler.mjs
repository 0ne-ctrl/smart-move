// I colori, le forme e i componenti sono in ../video/src, in comune col primo trailer. Quei file importano "remotion" e "react":
// così li trovano sempre nel node_modules di questa cartella (una copia sola, e non serve installare anche ../video).
import path from "node:path";

export const sharedModules = (config) => ({
  ...config,
  resolve: { ...config.resolve, modules: [path.resolve("node_modules"), "node_modules"] },
});
