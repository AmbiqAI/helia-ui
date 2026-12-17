// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026, Ambiq
// Generated from the JSDoc in the module beside it by `pnpm run declarations`.
/**
 * @typedef {object} HeliaDiscoverabilityOptions
 * @property {boolean} [ogImage] Per-page Open Graph image, generated at build. Default `true`.
 * @property {boolean} [jsonLd] WebSite, Organization, TechArticle and BreadcrumbList. Default `true`.
 * @property {boolean} [markdown] `<route>/index.md` renditions and the `alternate` link. Default `true`.
 * @property {boolean} [llms] `llms.txt`, `llms-full.txt` and `content-index.json`. Default `true`.
 */
/**
 * @typedef {object} ResolvedDiscoverability
 * @property {boolean} ogImage
 * @property {boolean} jsonLd
 * @property {boolean} markdown
 * @property {boolean} llms
 */
/**
 * @param {HeliaDiscoverabilityOptions | false | undefined} options
 * @returns {ResolvedDiscoverability}
 */
export function resolveDiscoverability(options: HeliaDiscoverabilityOptions | false | undefined): ResolvedDiscoverability;
/**
 * Splits a document into fenced-code and prose runs, in source order.
 *
 * @param {string} body
 * @returns {{ code: boolean; text: string }[]}
 */
export function splitFences(body: string): {
    code: boolean;
    text: string;
}[];
/**
 * @param {string} text
 * @param {(masked: string) => string} transform
 * @returns {string}
 */
export function withoutInlineCode(text: string, transform: (masked: string) => string): string;
/**
 * Drops MDX comments.
 *
 * A comment renders nothing, so a rendition carrying one states something the
 * page does not. It runs before everything else because a comment holds
 * whatever the author commented out -- tags, imports, a whole section -- and
 * none of that should reach a later pass as content.
 *
 * @param {string} text
 * @returns {string}
 */
export function stripComments(text: string): string;
/**
 * Drops the ESM at the top of an MDX file, statement by statement.
 *
 * A rendition is markdown for a reader that cannot resolve a module, so the
 * imports are noise and the tags they name are reduced separately. A statement
 * that opens a bracket carries the rest of itself on the lines that follow,
 * and those lines are JavaScript too: the depth is tracked from the opening
 * line through the closing `];` or `}` so that an `export const` publishes no
 * more of its body than an `import` does. See AmbiqAI/helia-ui#143.
 *
 * The unbracketed continuation -- an assignment broken across lines with no
 * bracket to close -- is not tracked, because nothing distinguishes its second
 * line from prose. Inline code is held out first: a prop carrying a code
 * sample holds whole statements of someone else's JavaScript, and none of it
 * is this file's ESM.
 *
 * @param {string} text
 * @returns {string}
 */
export function stripEsm(text: string): string;
/**
 * Drops MDX expressions.
 *
 * What `{count}` renders is whatever the page's scope makes of it, and a
 * rendition is read without that scope. The source of the expression is not
 * its value, so publishing it would state something the page never said; the
 * value is a documented loss. Runs after the tags are reduced, so the braces
 * left by then are the page's own and not a component's props. An unbalanced
 * brace is left alone, as is a brace inside inline code or escaped as `\{`.
 *
 * @param {string} text
 * @returns {string}
 */
export function stripExpressions(text: string): string;
/**
 * The sidecars a built page carries, in document order.
 *
 * @param {string} html
 * @returns {RenditionSidecar[]}
 */
export function collectSidecars(html: string): RenditionSidecar[];
/**
 * What the source pass hands each component occurrence, in source order.
 *
 * A kind is spliced only when the page rendered exactly as many sidecars of it
 * as the source has occurrences, because the sequence the two agree on is the
 * only thing that anchors one to the other: a card grid built by mapping over
 * a model is one tag in the source and ten cards on the page, and splicing
 * those in order would file the first card's line under the wrong heading.
 * Where they disagree the source-derived form stands, which loses nothing that
 * was not already lost. See AmbiqAI/helia-ui#167.
 *
 * @typedef {object} SidecarCursor
 * @property {(kind: RenditionKind) => string | null} take The next sidecar of this kind, or `null` to keep the source form.
 * @property {Map<RenditionKind, number>} counts How many occurrences of each kind the source pass has reached.
 * @property {ReadonlySet<string>} foreign Tag names the page imported from somewhere other than this package.
 */
/**
 * @param {readonly RenditionSidecar[]} sidecars
 * @param {ReadonlySet<string>} [foreign]
 * @returns {SidecarCursor}
 */
export function createSidecarCursor(sidecars: readonly RenditionSidecar[], foreign?: ReadonlySet<string>): SidecarCursor;
/**
 * The tag names a page bound to something other than one of these parts.
 *
 * `LinkCard` is Starlight's name as well as this package's, and the imports
 * are stripped before the tags are read, so without this a page writing
 * Starlight's card would have its own components counted as occurrences of a
 * part that states nothing, and the count guard would turn the splice off for
 * the whole page. Read off the body before anything is stripped from it.
 *
 * @param {string} body
 * @returns {Set<string>}
 */
export function foreignBindings(body: string): Set<string>;
/**
 * Reduces component and HTML tags to markdown.
 *
 * What a component renders is mostly its children, and dropping the tags is
 * the whole of it. What a card renders is its props: an attribute-only
 * `<LinkCard title href />` has no children at all, so stripping it publishes
 * nothing where the page shows a link and leaves a section index as a list of
 * orphan sentences. Anything carrying both a title and a target is
 * therefore emitted as a list item, and a titled `Card` as a heading over its
 * body. Nesting authored inside an element that renders as one of those goes
 * with it, which is the cheaper of the two losses.
 *
 * A prop whose value is an expression is a documented loss to this pass: its
 * value is the page's to compute and the source is all there is here. A part
 * that states its own rendition is handed back through `cursor`, which is what
 * recovers a transcript or a card built from a record. See AmbiqAI/helia-ui#143
 * and AmbiqAI/helia-ui#167.
 *
 * @param {string} text
 * @param {SidecarCursor | null} [cursor]
 * @returns {string}
 */
export function reduceTags(text: string, cursor?: SidecarCursor | null): string;
/**
 * The markdown rendition of one page: frontmatter gone, links resolved.
 *
 * `mdx` says whether a brace is syntax or a character. In an MDX page it opens
 * an expression and a comment renders nothing; in a plain markdown page both
 * are ordinary text, and dropping them would delete the page's own prose. It
 * defaults to `false`, the answer that changes nothing for a caller that does
 * not know; the plugin passes the page's own extension.
 *
 * @param {string} body
 * @param {object} options
 * @param {string} options.pageUrl
 * @param {string} options.origin
 * @param {string} options.title
 * @param {boolean} [options.mdx]
 * @param {readonly RenditionSidecar[]} [options.sidecars] What the built page's parts stated, in document order.
 * @param {(skip: SidecarSkip) => void} [options.onSidecarSkipped] Told which kind turned itself off, and what the two counts were.
 * @returns {string}
 */
export function renderMarkdown(body: string, options: {
    pageUrl: string;
    origin: string;
    title: string;
    mdx?: boolean | undefined;
    sidecars?: readonly RenditionSidecar[] | undefined;
    onSidecarSkipped?: ((skip: SidecarSkip) => void) | undefined;
}): string;
/**
 * @param {{ title: string; siteTitle: string; logo: string }} options
 * @returns {string}
 */
export function renderOgImage(options: {
    title: string;
    siteTitle: string;
    logo: string;
}): string;
/**
 * The pages under `directory` whose frontmatter sets `draft: true`, as
 * absolute paths in sorted order.
 *
 * A production build leaves a draft out entirely: not only its route and the
 * artifacts written here, but its compiled module too, which a bundler would
 * otherwise ship as a chunk anyone can fetch. A site's content loader asks
 * this which files to leave out of its glob, so it reads frontmatter the same
 * way this writer does.
 *
 * @param {string} directory
 * @returns {string[]}
 */
export function draftSources(directory: string): string[];
/**
 * The configured sidebar, flattened into the section path of each page.
 *
 * @typedef {object} SidebarTrails
 * @property {Map<string, string[]>} named Trail by slug, for a page the sidebar names outright.
 * @property {{ directory: string; trail: string[] }[]} autogenerated Trail by content directory, for pages Starlight expands off disk.
 */
/**
 * Flattens the configured sidebar into the section path of each page.
 *
 * @param {readonly SidebarItem[]} items
 * @param {string} base
 * @returns {SidebarTrails}
 */
export function sidebarTrails(items: readonly SidebarItem[], base: string): SidebarTrails;
/**
 * The trail down to one page, by slug and by the file it was authored in.
 *
 * A page an autogenerated entry picks up is matched on its path under the
 * content directory, which is what Starlight matches on, and every directory
 * between that entry's own and the file becomes a label: Starlight names an
 * autogenerated subgroup after its directory. Without this a site that
 * declares a group as `{ autogenerate: { directory } }` has every page in it
 * land under the catch-all heading, whatever the sidebar calls the group.
 *
 * @param {{ slug: string; contentPath: string }} page
 * @param {SidebarTrails} trails
 * @returns {string[] | null}
 */
export function trailFor(page: {
    slug: string;
    contentPath: string;
}, trails: SidebarTrails): string[] | null;
/**
 * @typedef {object} DiscoverabilityBuild
 * @property {string} root The project root, for the source paths and the git history.
 * @property {string} contentDir The directory of the docs pages.
 * @property {string} outDir The built site.
 * @property {string} site The deploy origin or any absolute URL on it.
 * @property {string} base The base path, `/helia-ui`.
 * @property {string} siteTitle
 * @property {string} [siteDescription]
 * @property {readonly SidebarItem[]} sidebar
 * @property {ResolvedDiscoverability} [resolved]
 * @property {(body: string) => string} [readBody] Puts an authored body into the MDX form the rendition logic reads. A framework whose pages are written in another dialect (mdsvex) supplies it.
 * @property {(sourcePath: string) => boolean} [mdx] Whether a source is read as MDX. By extension when unset.
 * @property {boolean} [sitemap] Writes `sitemap-index.xml` and `sitemap-0.xml`. Off for Starlight, which installs `@astrojs/sitemap` and runs it after this step.
 * @property {string} [blogDir] A blog collection, published as `rss.xml` when the directory exists.
 * @property {string} [logo] SVG markup for the Open Graph card. The Ambiq logo when unset.
 * @property {(message: string) => void} [warn] Where a skipped sidecar is reported.
 */
/**
 * @typedef {object} DiscoverabilityResult
 * @property {number} routes
 * @property {boolean} rss
 */
/**
 * Writes the Markdown renditions, Open Graph cards, `llms.txt`,
 * `llms-full.txt`, `content-index.json`, `robots.txt` and, where asked, the
 * sitemap and the RSS feed into a built site.
 *
 * @param {DiscoverabilityBuild} options
 * @returns {DiscoverabilityResult}
 */
export function writeDiscoverability(options: DiscoverabilityBuild): DiscoverabilityResult;
export type HeliaDiscoverabilityOptions = {
    /**
     * Per-page Open Graph image, generated at build. Default `true`.
     */
    ogImage?: boolean | undefined;
    /**
     * WebSite, Organization, TechArticle and BreadcrumbList. Default `true`.
     */
    jsonLd?: boolean | undefined;
    /**
     * `<route>/index.md` renditions and the `alternate` link. Default `true`.
     */
    markdown?: boolean | undefined;
    /**
     * `llms.txt`, `llms-full.txt` and `content-index.json`. Default `true`.
     */
    llms?: boolean | undefined;
};
export type ResolvedDiscoverability = {
    ogImage: boolean;
    jsonLd: boolean;
    markdown: boolean;
    llms: boolean;
};
export type EsmScan = {
    /**
     * Open brackets of every kind, carried into the next line.
     */
    depth: number;
    /**
     * Whether the line ended inside a template literal.
     */
    template: boolean;
};
export type Attribute = {
    /**
     * The value when it is a string literal, `null` when it is an expression.
     */
    text: string | null;
    /**
     * The value as authored, braces included.
     */
    raw: string;
};
export type ElementNode = {
    type: "element";
    name: string;
    attributes: Record<string, Attribute>;
    children: TagNode[];
};
export type TextNode = {
    type: "text";
    value: string;
};
export type TagNode = ElementNode | TextNode;
/**
 * What the source pass hands each component occurrence, in source order.
 *
 * A kind is spliced only when the page rendered exactly as many sidecars of it
 * as the source has occurrences, because the sequence the two agree on is the
 * only thing that anchors one to the other: a card grid built by mapping over
 * a model is one tag in the source and ten cards on the page, and splicing
 * those in order would file the first card's line under the wrong heading.
 * Where they disagree the source-derived form stands, which loses nothing that
 * was not already lost. See AmbiqAI/helia-ui#167.
 */
export type SidecarCursor = {
    /**
     * The next sidecar of this kind, or `null` to keep the source form.
     */
    take: (kind: RenditionKind) => string | null;
    /**
     * How many occurrences of each kind the source pass has reached.
     */
    counts: Map<RenditionKind, number>;
    /**
     * Tag names the page imported from somewhere other than this package.
     */
    foreign: ReadonlySet<string>;
};
/**
 * What a kind turning itself off on one route is worth saying.
 */
export type SidecarSkip = {
    kind: RenditionKind;
    /**
     * Occurrences the source has.
     */
    source: number;
    /**
     * Sidecars the built page carries.
     */
    page: number;
};
/**
 * The configured sidebar, flattened into the section path of each page.
 */
export type SidebarTrails = {
    /**
     * Trail by slug, for a page the sidebar names outright.
     */
    named: Map<string, string[]>;
    /**
     * Trail by content directory, for pages Starlight expands off disk.
     */
    autogenerated: {
        directory: string;
        trail: string[];
    }[];
};
export type DiscoverabilityBuild = {
    /**
     * The project root, for the source paths and the git history.
     */
    root: string;
    /**
     * The directory of the docs pages.
     */
    contentDir: string;
    /**
     * The built site.
     */
    outDir: string;
    /**
     * The deploy origin or any absolute URL on it.
     */
    site: string;
    /**
     * The base path, `/helia-ui`.
     */
    base: string;
    siteTitle: string;
    siteDescription?: string | undefined;
    sidebar: readonly SidebarItem[];
    resolved?: ResolvedDiscoverability | undefined;
    /**
     * Puts an authored body into the MDX form the rendition logic reads. A framework whose pages are written in another dialect (mdsvex) supplies it.
     */
    readBody?: ((body: string) => string) | undefined;
    /**
     * Whether a source is read as MDX. By extension when unset.
     */
    mdx?: ((sourcePath: string) => boolean) | undefined;
    /**
     * Writes `sitemap-index.xml` and `sitemap-0.xml`. Off for Starlight, which installs `@astrojs/sitemap` and runs it after this step.
     */
    sitemap?: boolean | undefined;
    /**
     * A blog collection, published as `rss.xml` when the directory exists.
     */
    blogDir?: string | undefined;
    /**
     * SVG markup for the Open Graph card. The Ambiq logo when unset.
     */
    logo?: string | undefined;
    /**
     * Where a skipped sidecar is reported.
     */
    warn?: ((message: string) => void) | undefined;
};
export type DiscoverabilityResult = {
    routes: number;
    rss: boolean;
};
/**
 * A sidebar entry as Starlight hands it back from `config:setup`.
 */
export type SidebarItem = {
    label?: string | undefined;
    slug?: string | undefined;
    link?: string | undefined;
    items?: SidebarItem[] | undefined;
    autogenerate?: {
        directory?: string;
        collapsed?: boolean;
    } | undefined;
    collapsed?: boolean | undefined;
};
export type PageRecord = {
    slug: string;
    route: string;
    url: string;
    title: string;
    description: string | undefined;
    headings: string[];
    sourcePath: string;
    lastModified: string | null;
    body: string;
    /**
     * The sidebar trail down to the page, or `null` if the sidebar omits it.
     */
    sections: string[] | null;
    /**
     * What the built page's own parts stated, in document order.
     */
    sidecars: readonly RenditionSidecar[];
};
/**
 * One part's own Markdown, as it stated it in the built HTML.
 */
export type RenditionSidecar = {
    kind: RenditionKind;
    markdown: string;
};
/**
 * What an element reduced to, and how the text around it must be joined.
 */
export type Reduction = {
    /**
     * `item` is one line of a list; `block` stands alone; `inline` is prose.
     */
    kind: "inline" | "item" | "block";
    text: string;
};
import type { RenditionKind } from './rendition.js';
export { markdownHref, ogImageHref, OG_IMAGE_SIZE, serializeJsonLd } from "./discoverability-head.js";
