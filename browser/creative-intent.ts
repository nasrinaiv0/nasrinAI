// Built into public/creative-intent.js with npm run build:browser.
// Shared creative-intent detection and universal slash-command registry.
type CreativeCapability = 'image' | 'video';

interface CreativeCommand {
  readonly capability: CreativeCapability | 'chat';
  readonly executeFirst: boolean;
  readonly requiresPhoto?: boolean;
  readonly prompt?: string;
}

interface CreativeShortcut extends CreativeCommand {
  readonly name: string;
  readonly args: string;
}

declare var NasrinCreativeIntent: Readonly<{
  detect(text: unknown): CreativeCapability | null;
  parseShortcut(text: unknown): CreativeShortcut | null;
  isImageEnhancement(text: unknown): boolean;
  parseVideoSeconds(text: unknown): number | null;
  registerImageEdits(list: unknown): void;
  pictureCount(text: unknown): number;
  MAX_PICTURES: number;
  commands: Readonly<Partial<Record<string, CreativeCommand>>>;
}>;

(() => {
  'use strict';

  const COMMANDS: Readonly<Partial<Record<string, CreativeCommand>>> = Object.freeze({
    clone: { capability: 'image', executeFirst: true, requiresPhoto: true },
    blur: { capability: 'image', executeFirst: true, requiresPhoto: true },
    'remove-background': { capability: 'image', executeFirst: true, requiresPhoto: true },
    upscale: { capability: 'image', executeFirst: true, requiresPhoto: true },
    image: { capability: 'image', executeFirst: true, requiresPhoto: false },
    video: { capability: 'video', executeFirst: true, requiresPhoto: false },
    rewrite: { capability: 'chat', executeFirst: true },
    translate: { capability: 'chat', executeFirst: true },
    summarize: { capability: 'chat', executeFirst: true },
    shorten: { capability: 'chat', executeFirst: true },
    expand: { capability: 'chat', executeFirst: true },
    proofread: { capability: 'chat', executeFirst: true },
    explain: { capability: 'chat', executeFirst: true },
    debug: { capability: 'chat', executeFirst: true },
    review: { capability: 'chat', executeFirst: true },
    research: { capability: 'chat', executeFirst: true },
    compare: { capability: 'chat', executeFirst: true },
    plan: { capability: 'chat', executeFirst: true },
    brainstorm: { capability: 'chat', executeFirst: true },
    email: { capability: 'chat', executeFirst: true },
    code: { capability: 'chat', executeFirst: true },
    analyze: { capability: 'chat', executeFirst: true },
    automate: { capability: 'chat', executeFirst: true },
    search: { capability: 'chat', executeFirst: true },
    browse: { capability: 'chat', executeFirst: true },
    remember: { capability: 'chat', executeFirst: true },
    recall: { capability: 'chat', executeFirst: true },
    library: { capability: 'chat', executeFirst: true },
    file: { capability: 'chat', executeFirst: true },
    document: { capability: 'chat', executeFirst: true },
    connect: { capability: 'chat', executeFirst: true }
  });

  const informational = /^(how|what|why|when|where|who|can you explain|tell me about|define)\b/i;
  const action = /\b(create|generate|make|design|draw|render|produce|animate|build|turn|need|want)\b/i;
  const imageTarget = /\b(image|images|picture|pictures|photo|photos|photograph|photographs|portrait|poster|thumbnail|logo|illustration|artwork|graphic|visual|banner|cover|wallpaper|icon)\b/i;
  const videoTarget = /\b(video|videos|clip|clips|short film|reel|reels|ad|ads|advertisement|commercial|promo|promotional video|video ad)\b/i;
  // "Edit these photos into a video", "make a video from these pictures": the
  // video is the deliverable even though photos are mentioned. Image
  // deliverables (thumbnail, logo, poster...) stay image requests.
  const imageDeliverable = /\b(thumbnail|poster|cover|banner|logo|icon|wallpaper)\b/;
  const photosIntoVideo = /\b(turn|animate|convert|make|edit|put|combine|compile|merge|assemble|stitch|create|generate|build|render|produce)\b[\s\S]*\b(into|as)\b[\s\S]*\b(video|clip|reel|movie|slideshow)\b/;
  const videoFromPhotos = /\b(video|clip|reel|movie|slideshow)\b[\s\S]*\b(from|using|out of|with)\b[\s\S]*\b(photos?|pictures?|images?|pics?)\b/;
  const imageEnhancement = /\b(enhance|enhancement|upscale|upscaling|sharpen|sharpening|deblur|denoise|restore|restoration|improve (?:the )?(?:image|photo|picture|quality)|higher resolution|high resolution|hd|4k|8k|make it clear(?:er)?|make this clear(?:er)?|less blurry|remove blur|fix blur)\b/i;

  // Picture-editing commands from the "/" menu catalog (registered once it loads).
  const IMAGE_EDITS = new Map<string, CreativeCommand>();
  function registerImageEdits(list: unknown): void {
    const entries: unknown[] = Array.isArray(list) ? list : [];
    for (const entry of entries) {
      if (!entry || typeof entry !== 'object') continue;
      const { kind, command, prompt } = entry as Partial<Record<'kind' | 'command' | 'prompt', unknown>>;
      if (kind !== 'image-edit' || typeof command !== 'string' || !/^[a-z0-9][a-z0-9-]{0,47}$/.test(command)
          || typeof prompt !== 'string' || Object.hasOwn(COMMANDS, command)) continue;
      IMAGE_EDITS.set(command, Object.freeze({ capability: 'image', executeFirst: true, requiresPhoto: true, prompt: prompt.slice(0, 600) }));
    }
  }

  function parseShortcut(text: unknown): CreativeShortcut | null {
    const match = String(text || '').trim().match(/^\/([a-z0-9][a-z0-9-]*)(?:\s+([\s\S]*))?$/i);
    if (!match) return null;
    const name = match[1].toLowerCase();
    const command = Object.hasOwn(COMMANDS, name) ? COMMANDS[name] : IMAGE_EDITS.get(name);
    if (!command) return null;
    return Object.freeze({ name, args: (match[2] || '').trim(), ...command });
  }

  function isImageEnhancement(text: unknown): boolean {
    const value = String(text || '').trim().toLowerCase();
    return imageEnhancement.test(value) && /\b(make|improve|enhance|upscale|sharpen|deblur|denoise|restore|convert|fix|please|turn)\b/.test(value);
  }

  function detect(text: unknown): CreativeCapability | null {
    const s = String(text || '').trim().toLowerCase();
    if (!s) return null;
    const shortcut = parseShortcut(s);
    if (shortcut) return shortcut.capability === 'image' || shortcut.capability === 'video' ? shortcut.capability : null;
    if (informational.test(s)) return null;

    // Enhancement requests often omit the word image/photo (e.g. “make it clear and HD”).
    // Route them to the existing image-edit endpoint rather than ordinary chat.
    if (isImageEnhancement(s)) return 'image';
    if (/\b(turn|animate|convert|make)\b[\s\S]*\b(into|as)\b[\s\S]*\b(video|clip|reel)\b/.test(s)) return 'video';
    if (!imageDeliverable.test(s) && (photosIntoVideo.test(s) || videoFromPhotos.test(s))) return 'video';
    if (imageTarget.test(s) && /\b(video thumbnail|thumbnail|poster|cover|banner|logo|icon|wallpaper|photo|photograph|picture|image)\b/.test(s)
        && action.test(s)) return 'image';

    const hasAction = action.test(s) || /\b(i'd like|i would like|can you|could you|please)\b/.test(s);
    if (!hasAction) return null;
    if (videoTarget.test(s)) return 'video';
    if (imageTarget.test(s)) return 'image';
    return null;
  }

  // "2 sec video of a kid laughing" -> 2. Only an explicit time unit counts, so
  // "60 fps" or "3 kids" never become a duration. Capped at the 60-second limit.
  function parseVideoSeconds(text: unknown): number | null {
    const match = String(text || '').toLowerCase().match(/(?:^|[^\d.])(\d{1,3})\s*-?\s*(seconds?|secs?|minutes?|mins?|s)\b/);
    if (!match) return null;
    const n = Number(match[1]) * (/^m/.test(match[2]) ? 60 : 1);
    return n >= 1 ? Math.min(60, n) : null;
  }

  // How many pictures were asked for: "4 pictures of…", "three logo options",
  // "a pair of posters". 1 when no number is given; at most MAX_PICTURES.
  const MAX_PICTURES = 4;
  const NUMBER_WORDS: Readonly<Partial<Record<string, number>>> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, couple: 2, pair: 2, isa: 1, dalawa: 2, tatlo: 3, apat: 4 };
  const PICTURE_COUNT = /\b(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|isa|dalawa|tatlo|apat|(?:a\s+)?(?:couple|pair)(?:\s+of)?)\s+(?:[a-z-]+\s+){0,3}?(pictures?|images?|photos?|pics?|logos?|posters?|illustrations?|drawings?|designs?|versions?|variations?|options?|wallpapers?|icons?|banners?|thumbnails?|avatars?|stickers?|mock-?ups?|renders?|artworks?|larawan)\b/i;
  function pictureCount(text: unknown): number {
    const m = PICTURE_COUNT.exec(String(text || ''));
    if (!m) return 1;
    const word = m[1].toLowerCase().replace(/^a\s+/, '').replace(/\s+of$/, '');
    const n = /^\d+$/.test(word) ? Number(word) : NUMBER_WORDS[word] || 1;
    return Math.max(1, Math.min(MAX_PICTURES, n));
  }

  globalThis.NasrinCreativeIntent = Object.freeze({ detect, parseShortcut, isImageEnhancement, parseVideoSeconds, registerImageEdits, pictureCount, MAX_PICTURES, commands: COMMANDS });
})();
