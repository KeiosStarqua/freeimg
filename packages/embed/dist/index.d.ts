export interface MediaContext {
    conversationId: string;
    authorId: string;
    epoch: number;
}
export interface MediaReader {
    download(reference: Record<string, unknown>, context: MediaContext, signal?: AbortSignal): Promise<{
        bytes: Uint8Array;
        manifest: {
            mime: string;
            width?: number | null;
            height?: number | null;
        };
    }>;
}
export interface PostReader {
    readPost(authorId: string, postId: string): Promise<Record<string, unknown> | null>;
}
export interface EmbedOptions {
    /** Owner pubkey for a social media reference; defaults to legacy "fimgur". */
    authorId?: string;
    conversationId?: string;
    epoch?: number;
    /** Freenet node websocket URL; defaults to same-origin /v1/contract/command. */
    wsUrl?: string;
    timeoutMs?: number;
    signal?: AbortSignal;
    /** Advanced/testing overrides. */
    media?: MediaReader;
    social?: PostReader;
}
export interface FreeimgImage {
    /** Blob URL ready for <img src>; call revoke() when done. */
    url: string;
    bytes: Uint8Array;
    mime: string;
    width: number | null;
    height: number | null;
    size: number;
    reference: Record<string, unknown>;
    revoke(): void;
}
/**
 * Download and verify a public Freeimg image and return a blob URL for <img>.
 * Accepts a `#i=<token>` / `#/i/<token>` link, a `#/p/<author>:<post>` post
 * link, a raw share token, a media reference object, or its JSON string.
 */
export declare function loadFreeimgImage(input: string | Record<string, unknown>, options?: EmbedOptions): Promise<FreeimgImage>;
