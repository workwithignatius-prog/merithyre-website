<?php
/**
 * Dashboard: a "Your website" box with the everyday shortcuts, shown first, and the WordPress
 * news boxes removed.
 */

defined( 'ABSPATH' ) || exit;

add_action(
	'wp_dashboard_setup',
	function () {
		remove_meta_box( 'dashboard_primary', 'dashboard', 'side' );
		remove_meta_box( 'dashboard_quick_press', 'dashboard', 'side' );
		remove_meta_box( 'dashboard_site_health', 'dashboard', 'normal' );
		wp_add_dashboard_widget( 'mh_website', 'Your website', 'mh_dashboard_widget' );

		// Put it first.
		global $wp_meta_boxes;
		$normal = $wp_meta_boxes['dashboard']['normal']['core'] ?? array();
		if ( isset( $normal['mh_website'] ) ) {
			$wp_meta_boxes['dashboard']['normal']['core'] = array( 'mh_website' => $normal['mh_website'] ) + $normal; // phpcs:ignore WordPress.WP.GlobalVariablesOverride
		}
	}
);

function mh_dashboard_widget() {
	$links = array();
	if ( current_user_can( 'edit_posts' ) ) {
		$links[] = array( admin_url( 'post-new.php' ), 'Write a blog post', 'dashicons-edit' );
		$links[] = array( admin_url( 'edit.php' ), 'All blog posts', 'dashicons-admin-post' );
	}
	if ( current_user_can( 'mh_edit_website' ) ) {
		$links[] = array( admin_url( 'admin.php?page=mh-website' ), 'Website settings', 'dashicons-admin-site-alt3' );
	}
	if ( current_user_can( 'mh_edit_pricing' ) ) {
		$links[] = array( admin_url( 'admin.php?page=mh-pricing' ), 'Pricing', 'dashicons-tag' );
	}
	if ( current_user_can( 'mh_edit_testimonials' ) ) {
		$links[] = array( admin_url( 'admin.php?page=mh-testimonials' ), 'Testimonials', 'dashicons-format-quote' );
	}
	if ( current_user_can( 'edit_pages' ) ) {
		$links[] = array( admin_url( 'edit.php?post_type=page' ), 'Legal pages', 'dashicons-media-text' );
	}
	if ( current_user_can( 'create_users' ) ) {
		$links[] = array( admin_url( 'user-new.php' ), 'Add a team member', 'dashicons-groups' );
	}
	echo '<ul class="mh-dash">';
	foreach ( $links as $l ) {
		printf( '<li><a href="%s"><span class="dashicons %s"></span>%s</a></li>', esc_url( $l[0] ), esc_attr( $l[2] ), esc_html( $l[1] ) );
	}
	echo '</ul>';

	$drafts = (int) wp_count_posts()->pending;
	if ( $drafts && current_user_can( 'publish_posts' ) ) {
		printf(
			'<p class="mh-pending"><a href="%s">%s waiting for review</a></p>',
			esc_url( admin_url( 'edit.php?post_status=pending' ) ),
			esc_html( sprintf( _n( '%d blog post', '%d blog posts', $drafts, 'merithyre-cms' ), $drafts ) )
		);
	}

	$last = (array) get_option( 'mh_publish_last', array() );
	echo '<p class="mh-last">';
	if ( $last ) {
		printf(
			'Last website update: %s %s ago by %s.',
			$last['ok'] ? '&#10003;' : '&#10007;',
			esc_html( human_time_diff( (int) $last['time'] ) ),
			esc_html( $last['who'] ?? '' )
		);
		if ( empty( $last['ok'] ) ) {
			echo ' ' . esc_html( $last['message'] ?? '' );
		}
	} else {
		echo 'Publishing a post or saving the Website, Pricing or Testimonials screens updates merithyre.ai in about 3 to 5 minutes.';
	}
	echo '</p>';
	if ( current_user_can( 'mh_publish_site' ) ) {
		printf(
			'<p><a class="button button-primary" href="%s">Publish website now</a> <a class="button" href="%s" target="_blank" rel="noopener">View merithyre.ai</a></p>',
			esc_url( wp_nonce_url( admin_url( 'admin-post.php?action=mh_publish_now' ), 'mh_publish_now' ) ),
			esc_url( MH_SITE_URL . '/' )
		);
	}
	?>
	<style>
		.mh-dash{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px;margin:4px 0 12px}
		.mh-dash a{display:flex;align-items:center;gap:8px;padding:10px 12px;border:1px solid #dcdcde;border-radius:6px;text-decoration:none;font-weight:500}
		.mh-dash a:hover{border-color:#2271b1;background:#f6f7f7}
		.mh-pending a{font-weight:600}
		.mh-last{color:#50575e}
	</style>
	<?php
}
