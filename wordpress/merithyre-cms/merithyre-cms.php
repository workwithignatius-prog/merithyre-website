<?php
/**
 * Plugin Name:       MeritHyre CMS
 * Description:       Turns this WordPress into the editor for merithyre.ai: Website, Pricing and Testimonials screens, Marketing and Sales roles, SEO fields, and automatic publishing to the live site.
 * Version:           1.0.0
 * Requires at least: 6.5
 * Requires PHP:      7.4
 * Requires Plugins:  secure-custom-fields
 * Author:            MeritHyre
 * License:           GPL-2.0-or-later
 * Text Domain:       merithyre-cms
 *
 * How it fits together
 * --------------------
 * - The team writes blog posts and the legal pages as normal WordPress posts and pages, and edits
 *   everything else on the Website, Pricing and Testimonials screens (Secure Custom Fields).
 * - /wp-json/merithyre/v1/export returns all published content as one JSON document.
 * - Saving or publishing anything asks GitHub to run the "Deploy" workflow, which downloads that
 *   JSON, rebuilds the static site and uploads it to Bluehost (see docs/CMS.md in the website repo).
 * - Visitors never see this WordPress: its front end redirects to the live site.
 */

defined( 'ABSPATH' ) || exit;

define( 'MH_CMS_VERSION', '1.0.0' );
define( 'MH_CMS_DIR', plugin_dir_path( __FILE__ ) );
define( 'MH_CMS_URL', plugin_dir_url( __FILE__ ) );

/**
 * The public website, without a trailing slash: Settings > Website publishing > Website address,
 * or MH_SITE_URL in wp-config.php (which wins). Defaults to https://merithyre.ai.
 */
function mh_site_url() {
	if ( defined( 'MH_SITE_URL' ) ) {
		return untrailingslashit( MH_SITE_URL );
	}
	$opt = (array) get_option( 'mh_publish', array() );
	return untrailingslashit( ( $opt['site_url'] ?? '' ) ?: 'https://merithyre.ai' );
}

require_once MH_CMS_DIR . 'includes/roles.php';
require_once MH_CMS_DIR . 'includes/fields.php';
require_once MH_CMS_DIR . 'includes/export.php';
require_once MH_CMS_DIR . 'includes/publish.php';
require_once MH_CMS_DIR . 'includes/headless.php';
require_once MH_CMS_DIR . 'includes/dashboard.php';
require_once MH_CMS_DIR . 'includes/starter.php';

register_activation_hook(
	__FILE__,
	function () {
		mh_cms_install_roles();
		// Fill the Website, Pricing and Testimonials screens with the current site content once.
		if ( ! get_option( 'mh_cms_defaults_done' ) ) {
			update_option( 'mh_cms_needs_defaults', 1, false );
		}
	}
);
