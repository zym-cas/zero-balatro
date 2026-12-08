/// <reference types="vite/client" />

declare module '*.wasm?url' {
  const src: string;
  export default src;
}

interface Window {
  webkitAudioContext?: typeof AudioContext;
}
