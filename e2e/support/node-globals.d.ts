/** The only Node globals the tests use. Declared here rather than adding Node's type package for them. */
declare const Buffer: { from(text: string): Uint8Array & { readonly byteLength: number } };
