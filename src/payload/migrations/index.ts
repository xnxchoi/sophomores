import * as migration_20261204_030000_pre_launch_message_confirmation from './20261204_030000_pre_launch_message_confirmation';
import * as migration_20261204_043000_edition_i_product_maximum from './20261204_043000_edition_i_product_maximum';
import * as migration_20261205_010000_cart_quantity_intent from './20261205_010000_cart_quantity_intent';
import * as migration_20261026_071140 from './20261026_071140';
import * as migration_20261027_124500_auth_integrity from './20261027_124500_auth_integrity';
import * as migration_20261101_000000_canonical_members from './20261101_000000_canonical_members';
import * as migration_20261101_081527_canonical_auth_schema from './20261101_081527_canonical_auth_schema';
import * as migration_20261102_000000_recovery_intake from './20261102_000000_recovery_intake';
import * as migration_20261103_070710_content_collections from './20261103_070710_content_collections';
import * as migration_20261106_000000_payment_safety from './20261106_000000_payment_safety';
import * as migration_20261109_142834_payload_commerce from './20261109_142834_payload_commerce';
import * as migration_20261109_150000_commerce_resolution_conflicts from './20261109_150000_commerce_resolution_conflicts';
import * as migration_20261110_052422_setlists_collaborative_tracks from './20261110_052422_setlists_collaborative_tracks';
import * as migration_20261114_000000_commerce_reconciliation from './20261114_000000_commerce_reconciliation';
import * as migration_20261114_085802_business_info from './20261114_085802_business_info';
import * as migration_20261114_210340_key_grant_intents from './20261114_210340_key_grant_intents';
import * as migration_20261118_091841_ds05_native_edition_display from './20261118_091841_ds05_native_edition_display';
import * as migration_20261119_123904_team_members from './20261119_123904_team_members';
import * as migration_20261119_190000_commerce_order_payment_unique from './20261119_190000_commerce_order_payment_unique';
import * as migration_20261120_021117_editorial_globals from './20261120_021117_editorial_globals';
import * as migration_20261120_062810_policy_locales from './20261120_062810_policy_locales';
import * as migration_20261121_011000_key_grant_hardening from './20261121_011000_key_grant_hardening';
import * as migration_20261122_061613_setlist_curator_grant from './20261122_061613_setlist_curator_grant';
import * as migration_20261122_065037_wallet_catch_up from './20261122_065037_wallet_catch_up';
import * as migration_20261122_153000_nfc_storage from './20261122_153000_nfc_storage';
import * as migration_20261122_160000_setlist_entries_running_order from './20261122_160000_setlist_entries_running_order';
import * as migration_20261122_160100_native_edition_settlement from './20261122_160100_native_edition_settlement';
import * as migration_20261122_220722_setlist_event from './20261122_220722_setlist_event';
import * as migration_20261123_030000_nfc_tap_handoffs from './20261123_030000_nfc_tap_handoffs';
import * as migration_20261123_040000_event_ticket_targets from './20261123_040000_event_ticket_targets';
import * as migration_20261123_045913_product_page_fields from './20261123_045913_product_page_fields';
import * as migration_20261124_120000_shared_event_ticket_binding from './20261124_120000_shared_event_ticket_binding';
import * as migration_20261124_121000_shared_guest_cart_kind from './20261124_121000_shared_guest_cart_kind';
import * as migration_20261124_130000_home_entry from './20261124_130000_home_entry';
import * as migration_20261124_140000_order_refund from './20261124_140000_order_refund';
import * as migration_20261127_033000_product_maximum_per_person from './20261127_033000_product_maximum_per_person';
import * as migration_20261127_100000_business_info_biz_num from './20261127_100000_business_info_biz_num';
import * as migration_20261127_110000_editions_cart_snapshot from './20261127_110000_editions_cart_snapshot';
import * as migration_20261128_120000_ticket_email_evidence from './20261128_120000_ticket_email_evidence';
import * as migration_20261129_052937_product_roman_count from './20261129_052937_product_roman_count';
import * as migration_20261129_130530_pre_launch_signups from './20261129_130530_pre_launch_signups';
import * as migration_20261129_200000_site_notices from './20261129_200000_site_notices';
import * as migration_20261129_200001_tonight_fields from './20261129_200001_tonight_fields';
import * as migration_20261129_230000_localized_content from './20261129_230000_localized_content';
import * as migration_20261130_043642_teaser_story from './20261130_043642_teaser_story';
import * as migration_20261130_050054_teaser_text_messages from './20261130_050054_teaser_text_messages';
import * as migration_20261130_052826_shop_lineup from './20261130_052826_shop_lineup';
import * as migration_20261130_120000_book_page_colours from './20261130_120000_book_page_colours';
import * as migration_20261201_184810_teaser_cms_lines from './20261201_184810_teaser_cms_lines';
import * as migration_20261202_010718_unsplash_feed from './20261202_010718_unsplash_feed';
import * as migration_20261202_011945_unsplash_image_url from './20261202_011945_unsplash_image_url';
import * as migration_20261203_000100_toss_additive from './20261203_000100_toss_additive';
import * as migration_20261203_165502_interface_copy from './20261203_165502_interface_copy';
import * as migration_20261203_170551_unsplash_placeholders from './20261203_170551_unsplash_placeholders';
import * as migration_20261204_000100_toss_key_fingerprint from './20261204_000100_toss_key_fingerprint';

import * as migration_20261206_030100_commerce_order_requests from "./20261206_030100_commerce_order_requests";
import * as migration_20261206_030200_member_saved_addresses from "./20261206_030200_member_saved_addresses";
import * as migration_20261206_140543_product_page_sections from "./20261206_140543_product_page_sections";
import * as migration_20261206_155754_venue_coordinates from "./20261206_155754_venue_coordinates";

export const migrations = [
  {
    up: migration_20261026_071140.up,
    down: migration_20261026_071140.down,
    name: '20261026_071140',
  },
  {
    up: migration_20261027_124500_auth_integrity.up,
    down: migration_20261027_124500_auth_integrity.down,
    name: '20261027_124500_auth_integrity',
  },
  {
    up: migration_20261101_000000_canonical_members.up,
    down: migration_20261101_000000_canonical_members.down,
    name: '20261101_000000_canonical_members',
  },
  {
    up: migration_20261101_081527_canonical_auth_schema.up,
    down: migration_20261101_081527_canonical_auth_schema.down,
    name: '20261101_081527_canonical_auth_schema',
  },
  {
    up: migration_20261102_000000_recovery_intake.up,
    down: migration_20261102_000000_recovery_intake.down,
    name: '20261102_000000_recovery_intake',
  },
  {
    up: migration_20261103_070710_content_collections.up,
    down: migration_20261103_070710_content_collections.down,
    name: '20261103_070710_content_collections',
  },
  {
    up: migration_20261106_000000_payment_safety.up,
    down: migration_20261106_000000_payment_safety.down,
    name: '20261106_000000_payment_safety',
  },
  {
    up: migration_20261109_142834_payload_commerce.up,
    down: migration_20261109_142834_payload_commerce.down,
    name: '20261109_142834_payload_commerce',
  },
  {
    up: migration_20261109_150000_commerce_resolution_conflicts.up,
    down: migration_20261109_150000_commerce_resolution_conflicts.down,
    name: '20261109_150000_commerce_resolution_conflicts',
  },
  {
    up: migration_20261110_052422_setlists_collaborative_tracks.up,
    down: migration_20261110_052422_setlists_collaborative_tracks.down,
    name: '20261110_052422_setlists_collaborative_tracks',
  },
  {
    up: migration_20261114_000000_commerce_reconciliation.up,
    down: migration_20261114_000000_commerce_reconciliation.down,
    name: '20261114_000000_commerce_reconciliation',
  },
  {
    up: migration_20261114_085802_business_info.up,
    down: migration_20261114_085802_business_info.down,
    name: '20261114_085802_business_info',
  },
  {
    up: migration_20261114_210340_key_grant_intents.up,
    down: migration_20261114_210340_key_grant_intents.down,
    name: '20261114_210340_key_grant_intents',
  },
  {
    up: migration_20261118_091841_ds05_native_edition_display.up,
    down: migration_20261118_091841_ds05_native_edition_display.down,
    name: '20261118_091841_ds05_native_edition_display',
  },
  {
    up: migration_20261119_123904_team_members.up,
    down: migration_20261119_123904_team_members.down,
    name: '20261119_123904_team_members',
  },
  {
    up: migration_20261119_190000_commerce_order_payment_unique.up,
    down: migration_20261119_190000_commerce_order_payment_unique.down,
    name: '20261119_190000_commerce_order_payment_unique',
  },
  {
    up: migration_20261120_021117_editorial_globals.up,
    down: migration_20261120_021117_editorial_globals.down,
    name: '20261120_021117_editorial_globals',
  },
  {
    up: migration_20261120_062810_policy_locales.up,
    down: migration_20261120_062810_policy_locales.down,
    name: '20261120_062810_policy_locales',
  },
  {
    up: migration_20261121_011000_key_grant_hardening.up,
    down: migration_20261121_011000_key_grant_hardening.down,
    name: '20261121_011000_key_grant_hardening',
  },
  {
    up: migration_20261122_061613_setlist_curator_grant.up,
    down: migration_20261122_061613_setlist_curator_grant.down,
    name: '20261122_061613_setlist_curator_grant',
  },
  {
    up: migration_20261122_065037_wallet_catch_up.up,
    down: migration_20261122_065037_wallet_catch_up.down,
    name: '20261122_065037_wallet_catch_up',
  },
  {
    up: migration_20261122_153000_nfc_storage.up,
    down: migration_20261122_153000_nfc_storage.down,
    name: '20261122_153000_nfc_storage',
  },
  {
    up: migration_20261122_160000_setlist_entries_running_order.up,
    down: migration_20261122_160000_setlist_entries_running_order.down,
    name: '20261122_160000_setlist_entries_running_order',
  },
  {
    up: migration_20261122_160100_native_edition_settlement.up,
    down: migration_20261122_160100_native_edition_settlement.down,
    name: '20261122_160100_native_edition_settlement',
  },
  {
    up: migration_20261122_220722_setlist_event.up,
    down: migration_20261122_220722_setlist_event.down,
    name: '20261122_220722_setlist_event',
  },
  {
    up: migration_20261123_030000_nfc_tap_handoffs.up,
    down: migration_20261123_030000_nfc_tap_handoffs.down,
    name: '20261123_030000_nfc_tap_handoffs',
  },
  {
    up: migration_20261123_040000_event_ticket_targets.up,
    down: migration_20261123_040000_event_ticket_targets.down,
    name: '20261123_040000_event_ticket_targets',
  },
  {
    up: migration_20261123_045913_product_page_fields.up,
    down: migration_20261123_045913_product_page_fields.down,
    name: '20261123_045913_product_page_fields',
  },
  {
    up: migration_20261124_120000_shared_event_ticket_binding.up,
    down: migration_20261124_120000_shared_event_ticket_binding.down,
    name: '20261124_120000_shared_event_ticket_binding',
  },
  {
    up: migration_20261124_121000_shared_guest_cart_kind.up,
    down: migration_20261124_121000_shared_guest_cart_kind.down,
    name: '20261124_121000_shared_guest_cart_kind',
  },
  {
    up: migration_20261124_130000_home_entry.up,
    down: migration_20261124_130000_home_entry.down,
    name: '20261124_130000_home_entry',
  },
  {
    up: migration_20261124_140000_order_refund.up,
    down: migration_20261124_140000_order_refund.down,
    name: '20261124_140000_order_refund',
  },
  {
    up: migration_20261127_033000_product_maximum_per_person.up,
    down: migration_20261127_033000_product_maximum_per_person.down,
    name: '20261127_033000_product_maximum_per_person',
  },
  {
    up: migration_20261127_100000_business_info_biz_num.up,
    down: migration_20261127_100000_business_info_biz_num.down,
    name: '20261127_100000_business_info_biz_num',
  },
  {
    up: migration_20261127_110000_editions_cart_snapshot.up,
    down: migration_20261127_110000_editions_cart_snapshot.down,
    name: '20261127_110000_editions_cart_snapshot',
  },
  {
    up: migration_20261128_120000_ticket_email_evidence.up,
    down: migration_20261128_120000_ticket_email_evidence.down,
    name: '20261128_120000_ticket_email_evidence',
  },
  {
    up: migration_20261129_052937_product_roman_count.up,
    down: migration_20261129_052937_product_roman_count.down,
    name: '20261129_052937_product_roman_count',
  },
  {
    up: migration_20261129_130530_pre_launch_signups.up,
    down: migration_20261129_130530_pre_launch_signups.down,
    name: '20261129_130530_pre_launch_signups',
  },
  {
    up: migration_20261129_200000_site_notices.up,
    down: migration_20261129_200000_site_notices.down,
    name: '20261129_200000_site_notices',
  },
  {
    up: migration_20261129_200001_tonight_fields.up,
    down: migration_20261129_200001_tonight_fields.down,
    name: '20261129_200001_tonight_fields',
  },
  {
    up: migration_20261129_230000_localized_content.up,
    down: migration_20261129_230000_localized_content.down,
    name: '20261129_230000_localized_content',
  },
  {
    up: migration_20261130_043642_teaser_story.up,
    down: migration_20261130_043642_teaser_story.down,
    name: '20261130_043642_teaser_story',
  },
  {
    up: migration_20261130_050054_teaser_text_messages.up,
    down: migration_20261130_050054_teaser_text_messages.down,
    name: '20261130_050054_teaser_text_messages',
  },
  {
    up: migration_20261130_052826_shop_lineup.up,
    down: migration_20261130_052826_shop_lineup.down,
    name: '20261130_052826_shop_lineup',
  },
  {
    up: migration_20261130_120000_book_page_colours.up,
    down: migration_20261130_120000_book_page_colours.down,
    name: '20261130_120000_book_page_colours',
  },
  {
    up: migration_20261201_184810_teaser_cms_lines.up,
    down: migration_20261201_184810_teaser_cms_lines.down,
    name: '20261201_184810_teaser_cms_lines',
  },
  {
    up: migration_20261202_010718_unsplash_feed.up,
    down: migration_20261202_010718_unsplash_feed.down,
    name: '20261202_010718_unsplash_feed',
  },
  {
    up: migration_20261202_011945_unsplash_image_url.up,
    down: migration_20261202_011945_unsplash_image_url.down,
    name: '20261202_011945_unsplash_image_url',
  },
  {
    up: migration_20261203_000100_toss_additive.up,
    down: migration_20261203_000100_toss_additive.down,
    name: '20261203_000100_toss_additive',
  },
  {
    up: migration_20261203_165502_interface_copy.up,
    down: migration_20261203_165502_interface_copy.down,
    name: '20261203_165502_interface_copy',
  },
  {
    up: migration_20261203_170551_unsplash_placeholders.up,
    down: migration_20261203_170551_unsplash_placeholders.down,
    name: '20261203_170551_unsplash_placeholders'
  },
  {
    up: migration_20261204_000100_toss_key_fingerprint.up,
    down: migration_20261204_000100_toss_key_fingerprint.down,
    name: '20261204_000100_toss_key_fingerprint'
  },
  { up: migration_20261204_030000_pre_launch_message_confirmation.up, down: migration_20261204_030000_pre_launch_message_confirmation.down, name: '20261204_030000_pre_launch_message_confirmation' },
  { up: migration_20261204_043000_edition_i_product_maximum.up, down: migration_20261204_043000_edition_i_product_maximum.down, name: '20261204_043000_edition_i_product_maximum' },
  { up: migration_20261205_010000_cart_quantity_intent.up, down: migration_20261205_010000_cart_quantity_intent.down, name: '20261205_010000_cart_quantity_intent' },
  { up: migration_20261206_030100_commerce_order_requests.up, down: migration_20261206_030100_commerce_order_requests.down, name: "20261206_030100_commerce_order_requests" },
  { up: migration_20261206_030200_member_saved_addresses.up, down: migration_20261206_030200_member_saved_addresses.down, name: "20261206_030200_member_saved_addresses" },
  { up: migration_20261206_140543_product_page_sections.up, down: migration_20261206_140543_product_page_sections.down, name: "20261206_140543_product_page_sections" },
  { up: migration_20261206_155754_venue_coordinates.up, down: migration_20261206_155754_venue_coordinates.down, name: "20261206_155754_venue_coordinates" },
];
