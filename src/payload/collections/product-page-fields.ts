import english from "../../../messages/en.json";
import { InlineToolbarFeature, ItalicFeature, LinkFeature, ParagraphFeature, lexicalEditor } from "@payloadcms/richtext-lexical";
import type { Field, StaticDescription } from "payload";
import { PALETTE, type PaletteName } from "../../utils/palette";
import { staffLabel } from "@/payload/staff-labels";
import { placeholderField } from "@/payload/fields/placeholder";

// Product page content (owner, 23 Nov: stripe.press-style content fields, "1. yes"; spec by UI-Commerce,
// product-content-fields-spec-20261123.md). Business-supplied content, edited in Payload (owner rule, 19 Nov).
// Every field is optional, so nothing blocks publishing; a missing field hides its section. Read access is the
// product's own (published and approved products only); no field here takes part in commerce.
const label = staffLabel;

// Paragraphs, italics and links to an outside page only (no internal-document links).
const proseEditor = lexicalEditor({ features: [ParagraphFeature(), ItalicFeature(), LinkFeature({ enabledCollections: [] }), InlineToolbarFeature()] });

const httpsOnly = (value: unknown) =>
  value == null || value === "" || (typeof value === "string" && value.startsWith("https://") && URL.canParse(value)) || "Use a full https:// link";
const wholeNumber = (value: unknown) => value == null || (Number.isSafeInteger(value) && Number(value) >= 0) || "Use a whole number, 0 or more";
const hexColour = (value: unknown) => value == null || value === "" || (typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value)) || "Use a colour like #f8f4ea";
const oneDecimal = (value: unknown) =>
  value == null || (typeof value === "number" && value >= 0 && Math.abs(value * 10 - Math.round(value * 10)) < 1e-9) || "Use a number with at most one decimal, 0 or more";

// The owner's palette as choices: its French name and hex, so an editor sees which colour it is.
const paletteOptions = (Object.keys(PALETTE) as PaletteName[]).map((name) => ({ label: name + " " + PALETTE[name].hex, value: name }));

// Grouped by where each field shows (owner, 29 Nov: "when editing, it needs to be very fucking clear where this thing
// goes"). The collapsibles are presentational only: every field keeps its page.* path and column. Each description names
// the spot and what shows when the field is empty.
const where = <P extends Record<string, string> | string | undefined = undefined>(description: StaticDescription, placeholder?: P) =>
  ({ description, ...(placeholder ? { placeholder } : {}) }) as { description: StaticDescription; placeholder?: P };

export const ProductPageFields: Field[] = [{
  name: "page", type: "group", label: label.productPage,
  fields: [
    { name: "editingLanguage", type: "ui", admin: { components: { Field: "@/payload/admin/localization/editing-language#EditingLanguage" } } },
    { type: "collapsible", label: label.productSectionShelf, fields: [
      { name: "shelfTitle", type: "text", localized: true, maxLength: 60, label: label.productShelfTitle, admin: { placeholder: label.productShelfTitleEmpty } },
      { name: "shelfOrder", type: "number", label: label.productShelfOrder,
        validate: (value: unknown) => value == null || Number.isSafeInteger(value) || "Use a whole number" },
      { name: "stageArt", type: "upload", relationTo: "media", label: label.productStageArt },
      placeholderField("stageArtPlaceholder", label.placeholderStageArt),
      placeholderField("photosPlaceholder", label.placeholderPhotos),
    ] },
    { type: "collapsible", label: label.productSectionTop, fields: [
      { name: "kicker", type: "text", localized: true, maxLength: 40, label: label.productKicker },
      { name: "byline", type: "text", localized: true, maxLength: 120, label: label.productByline },
      { name: "longDescription", type: "richText", localized: true, editor: proseEditor, label: label.productLongDescription },
    ] },
    { type: "collapsible", label: label.productSectionBuy, fields: [
      { name: "formats", type: "array", maxRows: 4, label: label.productOtherFormats, fields: [
        { name: "label", type: "text", localized: true, label: label.productLinkLabel },
        { name: "url", type: "text", validate: httpsOnly, label: label.productLinkURL },
        { name: "note", type: "text", localized: true, label: label.productFormatNote },
        { name: "effect", type: "select", defaultValue: "none", label: label.productFormatEffect, options: [
          { label: label.productEffectNone, value: "none" },
          { label: label.productEffectHologram, value: "hologram" },
          { label: label.radio, value: "radio" },
        ] },
      ] },
      // What this edition adds beyond what its rule includes (the book; for a bundle, membership and a Member Ticket),
      // e.g. what Premium adds. Empty until staff fill it; no sale fact is invented.
      { name: "inclusions", type: "array", maxRows: 8, label: label.productInclusions, admin: where(label.productInclusionsHelp), fields: [
        { name: "label", type: "text", localized: true, maxLength: 80, label: label.productListItem },
        { name: "note", type: "text", localized: true, maxLength: 120, label: label.productFormatNote },
      ] },
    ] },
    // The edition's own sections under its details (owner, 6 Dec: each edition its own page, edited in Payload). One block
    // type; its kind picks the composition the page draws. Empty: the edition's default sections (and their catalogue copy).
    { type: "collapsible", label: label.productSectionSections, fields: [
      { name: "sections", type: "blocks", maxRows: 8, label: label.productSections, admin: where(label.productSectionsHelp), blocks: [{
        slug: "edition-section", labels: { singular: label.productSectionKind, plural: label.productSections }, fields: [
          { name: "kind", type: "select", required: true, label: label.productSectionKind, options: [
            { label: label.productSectionKindCover, value: "cover" },
            { label: label.productSectionKindYearbook, value: "yearbook" },
            { label: label.productSectionKindMembership, value: "membership" },
            { label: label.productSectionKindTicket, value: "ticket" },
            { label: label.productSectionKindBlend, value: "blend" },
            { label: label.productSectionKindPlate, value: "plate" },
            { label: label.productSectionKindCustom, value: "custom" },
          ] },
          { name: "title", type: "text", localized: true, maxLength: 80, label: label.productSectionTitle },
          { name: "body", type: "textarea", localized: true, maxLength: 400, label: label.productSectionBody },
          // Only the compositions that draw a photograph offer the field (cover, yearbook, blend); the others would ignore it.
          { name: "image", type: "upload", relationTo: "media", label: label.productSectionImage,
            admin: { condition: (_data: unknown, siblingData: { kind?: string } | undefined) => ["cover", "yearbook", "blend"].includes(siblingData?.kind ?? "") } },
        ] }] },
    ] },
    { type: "collapsible", label: label.productSectionAbout, fields: [
      { name: "about", type: "group", label: label.productAbout, fields: [
        { name: "heading", type: "text", localized: true, maxLength: 40, label: label.productAboutHeading, admin: { placeholder: english.Customer.components_commerce_book_offer.aboutTheAuthor } },
        { name: "body", type: "richText", localized: true, editor: proseEditor, label: label.productAboutText },
        { name: "links", type: "array", maxRows: 6, label: label.productAboutLinks, fields: [
          { name: "label", type: "text", localized: true, label: label.productLinkLabel },
          { name: "url", type: "text", required: true, validate: httpsOnly, label: label.productLinkURL },
        ] },
      ] },
      { name: "praise", type: "array", maxRows: 8, label: label.productPraise, fields: [
        { name: "quote", type: "textarea", localized: true, maxLength: 600, label: label.productPraiseQuote },
        { name: "name", type: "text", localized: true, label: label.productPraiseName },
        { name: "role", type: "text", localized: true, label: label.productPraiseRole },
        { name: "url", type: "text", validate: httpsOnly, label: label.productLinkURL },
      ] },
    ] },
    { type: "collapsible", label: label.productSectionColophon, fields: [
      { name: "details", type: "group", label: label.productDetails, fields: [
        { name: "trimWidthMM", type: "number", validate: oneDecimal, label: label.productTrimWidth },
        { name: "trimHeightMM", type: "number", validate: oneDecimal, label: label.productTrimHeight },
        { name: "spineMM", type: "number", validate: oneDecimal, label: label.productSpine },
        { name: "weightG", type: "number", validate: wholeNumber, label: label.productWeight },
        { name: "pages", type: "number", validate: wholeNumber, label: label.productPages, admin: where(label.productPagesHelp) },
        // stripe.press's folios: the reading bar, the spread address and its link number these first pages i, ii, iii….
        { name: "romanCount", type: "number", validate: wholeNumber, label: label.productRomanPages },
        { name: "words", type: "number", validate: wholeNumber, label: label.productWords },
      ] },
      { name: "typefaces", type: "array", label: label.productTypefaces, fields: [
        { name: "name", type: "text", required: true, label: label.productPraiseName },
        { name: "foundry", type: "text", label: label.productFoundry },
      ] },
      { name: "materials", type: "array", label: label.productMaterials, fields: [{ name: "item", type: "text", localized: true, label: label.productListItem }] },
      { name: "techniques", type: "array", label: label.productTechniques, fields: [{ name: "item", type: "text", localized: true, label: label.productListItem }] },
      { name: "gallery", type: "array", maxRows: 12, label: label.productGallery, fields: [
        { name: "image", type: "upload", relationTo: "media", required: true, label: label.productGalleryImage },
        { name: "caption", type: "text", localized: true, label: label.productGalleryCaption },
      ] },
    ] },
    { type: "collapsible", label: label.productSectionBook, fields: [
      { name: "book", type: "group", label: label.productBook, admin: where(label.productBookHelp), fields: [
        { name: "coverDiffuse", type: "upload", relationTo: "media", label: label.productBookCoverArt },
        { name: "coverBumpBase", type: "upload", relationTo: "media", label: label.productBookGrainBump, admin: where(label.productBookGrainBumpHelp) },
        { name: "coverBumpCustom", type: "upload", relationTo: "media", label: label.productBookEmbossBump, admin: where(label.productBookEmbossBumpHelp) },
        { name: "coverFoil", type: "upload", relationTo: "media", label: label.productBookFoilMask, admin: where(label.productBookFoilMaskHelp) },
        { name: "coverGloss", type: "upload", relationTo: "media", label: label.productBookGlossMask, admin: where(label.productBookGlossMaskHelp) },
        { name: "coverGlitter", type: "upload", relationTo: "media", label: label.productBookGlitterTile, admin: where(label.productBookGlitterTileHelp) },
        // Owner, 30 Nov: one Edition I cover, told apart by material and a sticker. Each edition's finish and sticker
        // are its own; empty fields take the edition's default (resolved in code by the edition: shop/edition-finish.ts).
        { name: "finish", type: "select", label: label.productBookFinish, options: [
          { label: label.productBookFinishPaper, value: "paper" },
          { label: label.productBookFinishCloth, value: "cloth" },
          { label: label.productBookFinishGloss, value: "gloss" },
        ] },
        { name: "sticker", type: "group", label: label.productBookSticker, fields: [
          { name: "text", type: "text", maxLength: 12, label: label.productBookStickerText, admin: where(label.productBookStickerTextHelp) },
          { name: "image", type: "upload", relationTo: "media", label: label.productBookStickerImage, admin: where(label.productBookStickerImageHelp) },
          { name: "off", type: "checkbox", label: label.productBookStickerOff, admin: where(label.productBookStickerOffHelp) },
        ] },
        // stripe.press gives each book its own page colours (their palette.backgroundColor and color), taken while its
        // details are open (owner, 30 Nov: "They take on different colors per book. I'd like to keep that."). Chosen from
        // the owner's palette, which the colour hold keeps; used only when both are set.
        { name: "pageColours", type: "group", label: label.productBookPageColours, admin: where(label.productBookPageColoursHelp), fields: [
          { name: "ground", type: "select", label: label.productBookPageGround, options: paletteOptions },
          { name: "ink", type: "select", label: label.productBookPageInk, options: paletteOptions },
        ] },
        // The inside pages (owner, 29 Nov: the printed book's PDF, or a styled draft, chosen per book). Both are made into
        // page images in the staff member's browser (admin/book-pages) and written to `pages`, which Open book reads.
        { name: "insideSource", type: "select", defaultValue: "images", label: label.productBookInsideSource,
          admin: where(label.productBookInsideSourceHelp), options: [
            { label: label.productBookInsideImages, value: "images" },
            { label: label.productBookInsidePdf, value: "pdf" },
            { label: label.productBookInsideDraft, value: "draft" },
          ] },
        { name: "insideMaker", type: "ui", admin: { components: { Field: "@/payload/admin/book-pages/fields#InsidePagesMakerField" } } },
        { name: "draft", type: "group", label: label.productBookDraft,
          admin: { condition: (_data: unknown, siblingData: { insideSource?: string } | undefined) => siblingData?.insideSource === "draft" },
          fields: [
            { name: "pages", type: "array", maxRows: 200, label: label.productBookDraftPages, labels: { singular: label.productBookPage, plural: label.productBookDraftPages }, fields: [
              { name: "kind", type: "select", required: true, defaultValue: "prose", label: label.productBookDraftKind, options: [
                { label: label.productBookDraftKindPlain, value: "plain" },
                { label: label.productBookDraftKindLogo, value: "logo" },
                { label: label.productBookDraftKindTitle, value: "title" },
                { label: label.productBookDraftKindColophon, value: "colophon" },
                { label: label.productBookDraftKindContents, value: "contents" },
                { label: label.productBookDraftKindEpigraph, value: "epigraph" },
                { label: label.productBookDraftKindProse, value: "prose" },
                { label: label.productBookDraftKindHeading, value: "heading" },
              ] },
              { name: "heading", type: "text", maxLength: 120, label: label.productBookDraftHeading },
              { name: "body", type: "textarea", maxLength: 4000, label: label.productBookDraftBody, admin: where(label.productBookDraftBodyHelp) },
              { name: "folio", type: "text", maxLength: 12, label: label.productBookDraftFolio },
            ] },
            { name: "style", type: "group", label: label.productBookDraftStyle, fields: [
              { name: "paper", type: "text", defaultValue: "#f8f4ea", validate: hexColour, label: label.productBookDraftPaper, admin: where(label.productBookDraftColourHelp, "#f8f4ea") },
              { name: "ink", type: "text", defaultValue: "#1d1d1b", validate: hexColour, label: label.productBookDraftInk, admin: where(label.productBookDraftColourHelp, "#1d1d1b") },
              { name: "typeSize", type: "number", defaultValue: 36, min: 16, max: 96, label: label.productBookDraftTypeSize },
              { name: "leading", type: "number", defaultValue: 1.5, min: 1, max: 2.5, label: label.productBookDraftLeading },
              { name: "margin", type: "number", defaultValue: 150, min: 40, max: 400, label: label.productBookDraftMargin },
            ] },
          ] },
        { name: "pages", type: "array", maxRows: 1000, label: label.productBookPages, labels: { singular: label.productBookPage, plural: label.productBookPages }, admin: where(label.productBookPagesHelp), fields: [
          { name: "image", type: "upload", relationTo: "media", required: true, label: label.productBookPageImage },
        ] },
      ] },
    ] },
  ],
}];
