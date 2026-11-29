import english from "../../../messages/en.json";
import { InlineToolbarFeature, ItalicFeature, LinkFeature, ParagraphFeature, lexicalEditor } from "@payloadcms/richtext-lexical";
import type { Field } from "payload";

// Product page content (owner, 23 Nov: stripe.press-style content fields, "1. yes"; spec by UI-Commerce,
// product-content-fields-spec-20261123.md). Business-supplied content, edited in Payload (owner rule, 19 Nov).
// Every field is optional, so nothing blocks publishing; a missing field hides its section. Read access is the
// product's own (published and approved products only); no field here takes part in commerce.
const label = english.Staff.schema;

// Paragraphs, italics and links to an outside page only (no internal-document links).
const proseEditor = lexicalEditor({ features: [ParagraphFeature(), ItalicFeature(), LinkFeature({ enabledCollections: [] }), InlineToolbarFeature()] });

const httpsOnly = (value: unknown) =>
  value == null || value === "" || (typeof value === "string" && value.startsWith("https://") && URL.canParse(value)) || "Use a full https:// link";
const wholeNumber = (value: unknown) => value == null || (Number.isSafeInteger(value) && Number(value) >= 0) || "Use a whole number, 0 or more";
const oneDecimal = (value: unknown) =>
  value == null || (typeof value === "number" && value >= 0 && Math.abs(value * 10 - Math.round(value * 10)) < 1e-9) || "Use a number with at most one decimal, 0 or more";

// Grouped by where each field shows (owner, 29 Nov: "when editing, it needs to be very fucking clear where this thing
// goes"). The collapsibles are presentational only: every field keeps its page.* path and column. Each description names
// the spot and what shows when the field is empty.
const where = (description: string, placeholder?: string) => ({ description, ...(placeholder ? { placeholder } : {}) });

export const ProductPageFields: Field[] = [{
  name: "page", type: "group", label: label.productPage, admin: { description: label.productPageHelp },
  fields: [
    { type: "collapsible", label: label.productSectionShelf, fields: [
      { name: "shelfTitle", type: "text", maxLength: 60, label: label.productShelfTitle, admin: where(label.productShelfTitleHelp, label.productShelfTitleEmpty) },
      { name: "shelfOrder", type: "number", label: label.productShelfOrder, admin: where(label.productShelfOrderHelp),
        validate: (value: unknown) => value == null || Number.isSafeInteger(value) || "Use a whole number" },
      { name: "stageArt", type: "upload", relationTo: "media", label: label.productStageArt, admin: where(label.productStageArtHelp) },
    ] },
    { type: "collapsible", label: label.productSectionTop, fields: [
      { name: "kicker", type: "text", maxLength: 40, label: label.productKicker, admin: where(label.productKickerHelp, english.Customer.components_commerce_book_offer.book) },
      { name: "byline", type: "text", maxLength: 120, label: label.productByline, admin: where(label.productBylineHelp) },
      { name: "longDescription", type: "richText", editor: proseEditor, label: label.productLongDescription, admin: where(label.productLongDescriptionHelp) },
    ] },
    { type: "collapsible", label: label.productSectionBuy, fields: [
      { name: "formats", type: "array", maxRows: 4, label: label.productOtherFormats, admin: where(label.productOtherFormatsHelp), fields: [
        { name: "label", type: "text", required: true, label: label.productLinkLabel },
        { name: "url", type: "text", validate: httpsOnly, label: label.productLinkURL },
        { name: "note", type: "text", label: label.productFormatNote },
        { name: "effect", type: "select", defaultValue: "none", label: label.productFormatEffect, options: [
          { label: label.productEffectNone, value: "none" },
          { label: label.productEffectHologram, value: "hologram" },
          { label: label.radio, value: "radio" },
        ] },
      ] },
      // What this edition adds beyond what its rule includes (the book; for a bundle, membership and a Member Ticket),
      // e.g. what Premium adds. Empty until staff fill it; no sale fact is invented.
      { name: "inclusions", type: "array", maxRows: 8, label: label.productInclusions, admin: where(label.productInclusionsHelp), fields: [
        { name: "label", type: "text", required: true, maxLength: 80, label: label.productListItem },
        { name: "note", type: "text", maxLength: 120, label: label.productFormatNote },
      ] },
      // How the book reaches the buyer (shipping or pickup); empty until it's decided.
      { name: "delivery", type: "group", label: label.productDelivery, fields: [
        { name: "book", type: "richText", editor: proseEditor, label: label.productDeliveryBook, admin: where(label.productDeliveryBookHelp) },
      ] },
    ] },
    { type: "collapsible", label: label.productSectionAbout, fields: [
      { name: "about", type: "group", label: label.productAbout, admin: where(label.productAboutHelp), fields: [
        { name: "heading", type: "text", maxLength: 40, label: label.productAboutHeading, admin: where(label.productAboutHeadingHelp, english.Customer.components_commerce_book_offer.aboutTheAuthor) },
        { name: "body", type: "richText", editor: proseEditor, label: label.productAboutText },
        { name: "links", type: "array", maxRows: 6, label: label.productAboutLinks, fields: [
          { name: "label", type: "text", required: true, label: label.productLinkLabel },
          { name: "url", type: "text", required: true, validate: httpsOnly, label: label.productLinkURL },
        ] },
      ] },
      { name: "praise", type: "array", maxRows: 8, label: label.productPraise, admin: where(label.productPraiseHelp), fields: [
        { name: "quote", type: "textarea", required: true, maxLength: 600, label: label.productPraiseQuote },
        { name: "name", type: "text", required: true, label: label.productPraiseName },
        { name: "role", type: "text", label: label.productPraiseRole },
        { name: "url", type: "text", validate: httpsOnly, label: label.productLinkURL },
      ] },
    ] },
    { type: "collapsible", label: label.productSectionColophon, fields: [
      { name: "details", type: "group", label: label.productDetails, admin: where(label.productDetailsHelp), fields: [
        { name: "trimWidthMM", type: "number", validate: oneDecimal, label: label.productTrimWidth },
        { name: "trimHeightMM", type: "number", validate: oneDecimal, label: label.productTrimHeight },
        { name: "spineMM", type: "number", validate: oneDecimal, label: label.productSpine },
        { name: "weightG", type: "number", validate: wholeNumber, label: label.productWeight },
        { name: "pages", type: "number", validate: wholeNumber, label: label.productPages, admin: where(label.productPagesHelp) },
        // stripe.press's folios: the reading bar, the spread address and its link number these first pages i, ii, iii….
        { name: "romanCount", type: "number", validate: wholeNumber, label: label.productRomanPages,
          admin: { description: label.productRomanPagesHelp } },
        { name: "words", type: "number", validate: wholeNumber, label: label.productWords },
      ] },
      { name: "typefaces", type: "array", label: label.productTypefaces, admin: where(label.productColophonListHelp), fields: [
        { name: "name", type: "text", required: true, label: label.productPraiseName },
        { name: "foundry", type: "text", label: label.productFoundry },
      ] },
      { name: "materials", type: "array", label: label.productMaterials, admin: where(label.productColophonListHelp), fields: [{ name: "item", type: "text", required: true, label: label.productListItem }] },
      { name: "techniques", type: "array", label: label.productTechniques, admin: where(label.productColophonListHelp), fields: [{ name: "item", type: "text", required: true, label: label.productListItem }] },
      { name: "gallery", type: "array", maxRows: 12, label: label.productGallery, admin: where(label.productGalleryHelp), fields: [
        { name: "image", type: "upload", relationTo: "media", required: true, label: label.productGalleryImage },
        { name: "caption", type: "text", label: label.productGalleryCaption },
      ] },
    ] },
    { type: "collapsible", label: label.productSectionBook, fields: [
      { name: "book", type: "group", label: label.productBook, admin: where(label.productBookHelp), fields: [
        { name: "coverDiffuse", type: "upload", relationTo: "media", label: label.productBookCoverArt, admin: where(label.productBookCoverArtHelp) },
        { name: "coverBumpBase", type: "upload", relationTo: "media", label: label.productBookGrainBump, admin: where(label.productBookGrainBumpHelp) },
        { name: "coverBumpCustom", type: "upload", relationTo: "media", label: label.productBookEmbossBump, admin: where(label.productBookEmbossBumpHelp) },
        { name: "coverFoil", type: "upload", relationTo: "media", label: label.productBookFoilMask, admin: where(label.productBookFoilMaskHelp) },
        { name: "coverGloss", type: "upload", relationTo: "media", label: label.productBookGlossMask, admin: where(label.productBookGlossMaskHelp) },
        { name: "coverGlitter", type: "upload", relationTo: "media", label: label.productBookGlitterTile, admin: where(label.productBookGlitterTileHelp) },
        { name: "pages", type: "array", maxRows: 24, label: label.productBookPages, admin: where(label.productBookPagesHelp), fields: [
          { name: "front", type: "upload", relationTo: "media", label: label.productBookPageFront },
          { name: "back", type: "upload", relationTo: "media", label: label.productBookPageBack },
        ] },
      ] },
    ] },
  ],
}];
