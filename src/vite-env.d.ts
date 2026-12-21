/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_USE_CART_API?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
