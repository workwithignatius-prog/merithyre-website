<?php
/**
 * "Edit website": the website itself, full screen, where the team clicks on any text, button,
 * picture or list to change it, then presses Publish. The page runs in a frame with ?mh-edit
 * and talks to assets/editor.js (this screen) through postMessage; see the website repo's
 * src/components/cms/edit-runtime.ts for the other side.
 */

defined( 'ABSPATH' ) || exit;

/** Pages offered in the page menu: [path, name]. */
function mh_editor_pages() {
	return apply_filters(
		'mh_editor_pages',
		array(
			array( '/', 'Home' ),
			array( '/pricing/', 'Pricing' ),
			array( '/start-free-trial/', 'Free trial' ),
			array( '/staffing/', 'Solutions: Staffing agencies' ),
			array( '/enterprise/', 'Solutions: Enterprise' ),
			array( '/smbs-midmarket/', 'Solutions: SMBs and mid-market' ),
			array( '/startups/', 'Solutions: Startups' ),
			array( '/about-us/', 'About us' ),
			array( '/contact-us/', 'Contact us' ),
			array( '/blog/', 'Blog (page heading)' ),
		)
	);
}

add_action(
	'admin_menu',
	function () {
		$hook = add_menu_page( 'Edit website', 'Edit website', 'mh_edit_pricing', 'mh-editor', 'mh_editor_page', 'dashicons-edit-page', 2 );
		add_action(
			'admin_enqueue_scripts',
			function ( $current ) use ( $hook ) {
				if ( $current !== $hook ) {
					return;
				}
				wp_enqueue_media();
				wp_enqueue_style( 'mh-editor', MH_CMS_URL . 'assets/editor.css', array(), MH_CMS_VERSION );
				wp_enqueue_script( 'mh-editor', MH_CMS_URL . 'assets/editor.js', array(), MH_CMS_VERSION, true );
				$publish = mh_publish_config();
				wp_add_inline_script(
					'mh-editor',
					'window.MH_EDITOR = ' . wp_json_encode(
						array(
							'rest'       => esc_url_raw( rest_url( 'merithyre/v1/editor' ) ),
							'nonce'      => wp_create_nonce( 'wp_rest' ),
							'site'       => mh_site_url(),
							'pages'      => mh_editor_pages(),
							'user'       => wp_get_current_user()->display_name,
							'connected'  => mh_publish_ready(),
							'adminUrl'   => admin_url(),
							'postsUrl'   => current_user_can( 'edit_posts' ) ? admin_url( 'edit.php' ) : '',
							'legalUrl'   => current_user_can( 'edit_pages' ) ? admin_url( 'edit.php?post_type=page' ) : '',
							'actionsUrl' => $publish['repo'] ? 'https://github.com/' . $publish['repo'] . '/actions' : '',
						)
					) . ';',
					'before'
				);
			}
		);
	}
);

function mh_editor_page() {
	echo '<div id="mh-editor"><div class="mh-loading">Loading the website…</div></div>';
	echo '<noscript>The editor needs JavaScript.</noscript>';
}

// Full screen: no admin bar or menu around the editor.
add_filter(
	'admin_body_class',
	function ( $classes ) {
		$screen = get_current_screen();
		return $screen && 'toplevel_page_mh-editor' === $screen->id ? $classes . ' mh-editor-screen' : $classes;
	}
);
