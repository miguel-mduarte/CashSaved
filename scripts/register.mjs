// O carregador nativo do Node remove tipos. Resolva o alias do tsconfig para regras puras.
import { registerHooks } from "node:module";
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("@/")) {
      return next(
        new URL("../src/" + specifier.slice(2) + ".ts", import.meta.url).href,
        context,
      );
    }
    return next(specifier, context);
  },
});
